import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription, of, switchMap } from 'rxjs';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { RadioButtonModule } from 'primeng/radiobutton';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { DataService } from '../../../core/services/data.service';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthModalService } from '../../../core/auth/auth-modal.service';
import { isValidIndianPhone } from '../../../core/utils/auth-form.util';
import { clearFieldError, FieldErrorMap, focusAndScrollToField } from '../../../core/utils/form-error.util';
import { buildCartItemFromProduct, Cart, CartItem } from '../../../core/models/cart.model';
import { Product } from '../../../core/models/product.model';
import { UserAddress } from '../../../core/models/user.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';
import { KsQuantityStepperComponent } from '../../../shared/components/ks-quantity-stepper/ks-quantity-stepper.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    CheckboxModule,
    InputTextModule,
    RadioButtonModule,
    TagModule,
    TextareaModule,
    IndianCurrencyPipe,
    KsQuantityStepperComponent,
  ],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
})
export class CartComponent implements OnInit, OnDestroy {
  cart = signal<Cart | null>(null);
  isLoading = signal<boolean>(true);
  isPlacingOrder = signal<boolean>(false);
  orderPlacedSuccess = signal<string | null>(null);
  errorMessage = signal<string | null>(null);
  toastMessage = signal<string | null>(null);

  paymentMode = signal<'upi' | 'cod' | 'debt'>('cod');
  dispatchSlot = signal<'morning' | 'afternoon'>('morning');
  featuredStaples = signal<Product[]>([]);

  merchantSummary = computed(() => this.authService.merchantSummary());
  canPayViaCredit = computed(() => {
    const m = this.merchantSummary();
    const c = this.cart();
    if (!this.authService.isMerchant() || !m || m.status !== 'active' || !c) return false;
    return c.total <= m.availableCredit;
  });

  savedAddresses = signal<UserAddress[]>([]);
  addressesLoading = signal<boolean>(false);
  selectedAddressId = signal<string>('new');
  addressFieldErrors = signal<FieldErrorMap>({});
  saveNewAddress = true;
  newAddressLabel = 'Home';
  deliveryRecipient = '';
  deliveryPhone = '';
  deliveryAddressLine = '';
  deliveryCity = '';
  deliveryState = 'Tamil Nadu';
  deliveryCountry = 'India';
  deliveryPincode = '';
  brokenImageIds = signal<Set<string>>(new Set());

  private sub?: Subscription;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private redirectTimer?: ReturnType<typeof setTimeout>;

  markImageBroken(id: string): void {
    const next = new Set(this.brokenImageIds());
    next.add(id);
    this.brokenImageIds.set(next);
  }

  isImageBroken(id: string): boolean {
    return this.brokenImageIds().has(id);
  }

  itemMrpTotal(item: CartItem): number {
    return Math.round((item.mrp || item.rate) * item.qty * 100) / 100;
  }

  itemSavings(item: CartItem): number {
    const diff = (item.mrp || item.rate) - item.rate;
    return diff > 0 ? Math.round(diff * item.qty * 100) / 100 : 0;
  }

  itemDiscountPct(item: CartItem): number {
    if (!item.mrp || item.mrp <= item.rate) return 0;
    return Math.round(((item.mrp - item.rate) / item.mrp) * 100);
  }

  totalSavings = computed(() => {
    const c = this.cart();
    if (!c || !c.items) return 0;
    return c.items.reduce((acc, item) => {
      const saved = Math.max(0, (item.mrp || item.rate) - item.rate);
      return acc + saved * item.qty;
    }, 0);
  });

  freeFreightProgress = computed(() => {
    const c = this.cart();
    if (!c) return { achieved: false, needed: 999, pct: 0 };
    const subtotal = c.subtotal || 0;
    const threshold = 999;
    if (subtotal >= threshold) {
      return { achieved: true, needed: 0, pct: 100 };
    }
    return {
      achieved: false,
      needed: Math.max(0, threshold - subtotal),
      pct: Math.min(100, Math.round((subtotal / threshold) * 100)),
    };
  });

  constructor(
    private dataService: DataService,
    public authService: AuthService,
    private authModal: AuthModalService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.sub = this.dataService.cart$.subscribe((cartData) => {
      this.cart.set(cartData);
      this.isLoading.set(false);
    });

    this.prefillAddressFromUser();
    if (this.authService.isAuthenticated()) {
      this.loadSavedAddresses();
    }
    if (this.authService.isMerchant()) {
      this.syncMerchantProfileAndRates();
    }

    this.dataService.getFeaturedProducts().subscribe({
      next: (products) => this.featuredStaples.set(products.slice(0, 4)),
    });
  }

  private prefillAddressFromUser(): void {
    const user = this.authService.currentUser();
    if (user?.name && !this.deliveryRecipient) this.deliveryRecipient = user.name;
    if (user?.phone && !this.deliveryPhone) this.deliveryPhone = user.phone;
    if (user?.address && !this.deliveryAddressLine) this.deliveryAddressLine = user.address;
    if (user?.city && !this.deliveryCity) this.deliveryCity = user.city;
    if (user?.state) this.deliveryState = user.state;
    if (user?.country) this.deliveryCountry = user.country;
    if (user?.pincode && !this.deliveryPincode) this.deliveryPincode = user.pincode;
  }

  loadSavedAddresses(): void {
    this.addressesLoading.set(true);
    this.dataService.getAddresses().subscribe({
      next: (items) => {
        this.savedAddresses.set(items);
        if (items.length > 0) {
          const def = items.find((a) => a.isDefault) ?? items[0];
          this.selectedAddressId.set(def.id);
        } else {
          this.selectedAddressId.set('new');
        }
        this.addressesLoading.set(false);
      },
      error: () => {
        this.addressesLoading.set(false);
      },
    });
  }

  private syncMerchantProfileAndRates(): void {
    this.dataService.getMerchantProfile().subscribe({
      error: () => {},
    });
    const currentCart = this.cart();
    if (currentCart && currentCart.items.length > 0) {
      this.dataService.getProducts({ pageSize: 100 }).subscribe({
        next: (res) => {
          const byId = new Map(res.items.map((p) => [p.id, p]));
          for (const item of currentCart.items) {
            const p = byId.get(item.productId);
            if (!p) continue;
            const matchedVariant = item.variantId
              ? p.variants?.find((v) => v.id === item.variantId)
              : p.variants?.find((v) => v.isDefault);
            const livePrice = matchedVariant ? matchedVariant.sellingPrice : p.sellingPrice;
            if (livePrice !== item.rate) {
              this.dataService.removeFromCart(item.productId, item.variantId).subscribe(() => {
                this.dataService
                  .addToCart({
                    ...item,
                    rate: livePrice,
                    lineTotal: Math.round(item.qty * livePrice * 100) / 100,
                    tierLabel: p.labelText || (p.isSpecialOffer ? 'Merchant Rate' : item.tierLabel),
                  })
                  .subscribe();
              });
            }
          }
        },
      });
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.toastTimer) clearTimeout(this.toastTimer);
    if (this.redirectTimer) clearTimeout(this.redirectTimer);
  }

  updateQty(item: CartItem, delta: number): void {
    this.setQty(item, item.qty + delta);
  }

  setQty(item: CartItem, qty: number): void {
    if (qty <= 0) {
      this.removeItem(item.productId, item.variantId);
    } else if (qty !== item.qty) {
      this.dataService.updateCartItem(item.productId, qty, item.variantId).subscribe();
    }
  }

  removeItem(productId: string, variantId?: string): void {
    this.dataService.removeFromCart(productId, variantId).subscribe(() => {
      this.showToast('Item removed from cart');
    });
  }

  clearCart(): void {
    this.dataService.clearCart().subscribe(() => {
      this.showToast('Cart cleared');
    });
  }

  addQuickStaple(p: Product): void {
    this.dataService
      .addToCart(buildCartItemFromProduct(p, 1))
      .subscribe(() => {
        this.showToast(`Added ${p.nameEn} to cart!`);
      });
  }

  clearCartFieldError(key: string): void {
    clearFieldError(this.addressFieldErrors, key);
    if (this.errorMessage()) {
      this.errorMessage.set(null);
    }
  }

  onAddressOptionChange(nextId: string): void {
    this.selectedAddressId.set(nextId);
    if (nextId !== 'new') {
      this.addressFieldErrors.set({});
    }
    if (this.errorMessage()) {
      this.errorMessage.set(null);
    }
  }

  checkout(): void {
    const c = this.cart();
    if (!c || c.items.length === 0) {
      this.errorMessage.set('Your cart is empty. Please add items before checking out.');
      return;
    }

    if (!this.authService.isAuthenticated()) {
      this.authModal.open({
        message: 'Sign in or create an account in 1 step to place your order.',
        onSuccess: () => {
          this.prefillAddressFromUser();
          this.loadSavedAddresses();
          if (this.authService.isMerchant()) {
            this.syncMerchantProfileAndRates();
          }
          this.showToast('Signed in! Review your delivery details and place order.');
        },
      });
      return;
    }

    const user = this.authService.currentUser();
    const slotText =
      this.dispatchSlot() === 'morning'
        ? 'Morning Delivery (06:00 AM - 09:00 AM)'
        : 'Afternoon Delivery (01:00 PM - 04:00 PM)';

    const activePaymentMode: 'upi' | 'cod' | 'debt' =
      this.paymentMode() === 'upi'
        ? 'cod'
        : this.paymentMode() === 'debt' && !this.authService.isMerchant()
          ? 'cod'
          : this.paymentMode();

    const selectedId = this.selectedAddressId();
    const chosenSaved = selectedId !== 'new' ? this.savedAddresses().find((a) => a.id === selectedId) : undefined;

    if (!chosenSaved) {
      const errors: FieldErrorMap = {};
      let firstKey: string | null = null;
      const addErr = (key: string, msg: string) => {
        errors[key] = msg;
        if (!firstKey) firstKey = key;
      };

      const rawPhone = this.deliveryPhone.trim();
      if (this.savedAddresses().length > 0 && rawPhone && !isValidIndianPhone(rawPhone)) {
        addErr('cart-phone', 'Enter a valid 10-digit mobile number.');
      }
      if (this.deliveryAddressLine.trim().length < 5) {
        addErr('cart-addressLine', 'Enter street / door no. and landmark.');
      }
      if (this.deliveryCity.trim().length < 2) {
        addErr('cart-city', 'Enter city or town.');
      }
      const country = (this.deliveryCountry || 'India').trim().toLowerCase();
      const pin = this.deliveryPincode.trim();
      if (country === 'india' ? !/^\d{6}$/.test(pin) : !/^[A-Za-z0-9 -]{4,10}$/.test(pin)) {
        addErr('cart-pincode', country === 'india' ? 'Enter a valid 6-digit pincode.' : 'Enter a valid postal code.');
      }

      if (firstKey) {
        this.addressFieldErrors.set(errors);
        focusAndScrollToField(firstKey);
        return;
      }
    }
    this.addressFieldErrors.set({});

    this.errorMessage.set(null);
    this.isPlacingOrder.set(true);

    const recipientName = chosenSaved?.recipientName || this.deliveryRecipient.trim() || user?.name || 'Customer';
    const phone = chosenSaved?.phone || this.deliveryPhone.trim() || user?.phone || '9876543210';
    const addressLine = chosenSaved?.addressLine || this.deliveryAddressLine.trim();
    const city = chosenSaved?.city || this.deliveryCity.trim();
    const pincode = chosenSaved?.pincode || this.deliveryPincode.trim();

    const shouldSaveNew = !chosenSaved && this.saveNewAddress && this.savedAddresses().length < 10;
    const ensureAddress$ = shouldSaveNew
      ? this.dataService.createAddress({
          label: this.newAddressLabel.trim() || 'Home',
          recipientName,
          phone,
          addressLine,
          city,
          state: this.deliveryState.trim(),
          country: this.deliveryCountry.trim() || 'India',
          pincode,
          isDefault: this.savedAddresses().length === 0,
        })
      : of(chosenSaved ?? null);

    ensureAddress$
      .pipe(
        switchMap((resolvedAddr) =>
          this.dataService.placeOrder({
            addressId: resolvedAddr?.id,
            paymentMode: activePaymentMode,
            dispatchSlot: slotText,
            deliveryAddress: {
              recipientName: resolvedAddr?.recipientName || recipientName,
              phone: resolvedAddr?.phone || phone,
              addressLine: resolvedAddr?.addressLine || addressLine,
              city: resolvedAddr?.city || city,
              pincode: resolvedAddr?.pincode || pincode,
            },
          })
        )
      )
      .subscribe({
        next: (order) => {
          this.isPlacingOrder.set(false);
          this.orderPlacedSuccess.set(order.orderNo);
          if (this.redirectTimer) clearTimeout(this.redirectTimer);
          this.redirectTimer = setTimeout(() => {
            this.router.navigate(['/orders']);
          }, 1800);
        },
        error: (err) => {
          this.isPlacingOrder.set(false);
          this.errorMessage.set(err?.error?.error || err?.message || 'Failed to place order. Please try again.');
        },
      });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set(null);
    }, 3000);
  }

  dismissToast(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage.set(null);
  }

  dismissError(): void {
    this.errorMessage.set(null);
  }
}
