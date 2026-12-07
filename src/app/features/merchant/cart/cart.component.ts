import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthModalService } from '../../../core/auth/auth-modal.service';
import { Cart, CartItem } from '../../../core/models/cart.model';
import { Product } from '../../../core/models/product.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IndianCurrencyPipe],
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

  paymentMode = signal<'upi' | 'cod'>('upi');
  dispatchSlot = signal<'morning' | 'afternoon'>('morning');
  featuredStaples = signal<Product[]>([]);

  deliveryAddressLine = '';
  deliveryCity = '';
  deliveryPincode = '';

  private sub?: Subscription;
  private toastTimer?: ReturnType<typeof setTimeout>;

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

    const user = this.authService.currentUser();
    if (user?.city) {
      this.deliveryCity = user.city;
    }

    this.dataService.getFeaturedProducts().subscribe({
      next: (products) => this.featuredStaples.set(products.slice(0, 4)),
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  updateQty(item: CartItem, delta: number): void {
    const newQty = item.qty + delta;
    if (newQty <= 0) {
      this.removeItem(item.productId);
    } else {
      this.dataService.updateCartItem(item.productId, newQty).subscribe();
    }
  }

  removeItem(productId: string): void {
    this.dataService.removeFromCart(productId).subscribe(() => {
      this.showToast('Item removed from cart');
    });
  }

  clearCart(): void {
    this.dataService.clearCart().subscribe(() => {
      this.showToast('Cart cleared');
    });
  }

  addQuickStaple(p: Product): void {
    const rate = p.sellingPrice ?? p.wholesaleRate;
    this.dataService
      .addToCart({
        productId: p.id,
        sku: p.sku,
        nameEn: p.nameEn,
        nameTa: p.nameTa || '',
        brand: p.brand,
        imageUrl: p.imageUrl,
        packUnit: p.packUnit,
        qty: 1,
        rate,
        mrp: p.mrp,
        gstSlab: p.gstSlab || 0,
        gstAmount: 0,
        lineTotal: rate,
        tierLabel: p.labelText || 'Offer Price',
        hsn: p.hsn || '',
      })
      .subscribe(() => {
        this.showToast(`Added ${p.nameEn} to cart!`);
      });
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
          const cur = this.authService.currentUser();
          if (cur?.city) this.deliveryCity = cur.city;
          this.showToast('Signed in! Review your delivery details and place order.');
        },
      });
      return;
    }

    const user = this.authService.currentUser();
    this.errorMessage.set(null);
    this.isPlacingOrder.set(true);
    const slotText =
      this.dispatchSlot() === 'morning'
        ? 'Morning Delivery (06:00 AM - 09:00 AM)'
        : 'Afternoon Delivery (01:00 PM - 04:00 PM)';

    this.dataService
      .placeOrder({
        paymentMode: this.paymentMode(),
        dispatchSlot: slotText,
        deliveryAddress: {
          recipientName: user?.name || 'Customer',
          phone: user?.phone || '9876543210',
          addressLine: this.deliveryAddressLine.trim() || 'Primary Delivery Address',
          city: this.deliveryCity.trim() || 'Madurai',
          pincode: this.deliveryPincode.trim() || '625001',
        },
      })
      .subscribe({
        next: (order) => {
          this.isPlacingOrder.set(false);
          this.orderPlacedSuccess.set(order.orderNo);
          setTimeout(() => {
            this.router.navigate(['/orders']);
          }, 1500);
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
    }, 2500);
  }

  dismissError(): void {
    this.errorMessage.set(null);
  }
}
