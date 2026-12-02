import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Cart, CartItem } from '../../../core/models/cart.model';
import { Product } from '../../../core/models/product.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IndianCurrencyPipe],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss'
})
export class CartComponent implements OnInit, OnDestroy {
  cart = signal<Cart | null>(null);
  isLoading = signal<boolean>(true);
  isPlacingOrder = signal<boolean>(false);
  orderPlacedSuccess = signal<string | null>(null);
  errorMessage = signal<string | null>(null);
  toastMessage = signal<string | null>(null);

  paymentMode = signal<'khata' | 'upi' | 'cod'>('khata');
  dispatchSlot = signal<'morning' | 'afternoon'>('morning');
  featuredStaples = signal<Product[]>([]);

  private sub?: Subscription;
  private toastTimer?: any;

  // Computed wholesale metrics
  totalSavings = computed(() => {
    const c = this.cart();
    if (!c || !c.items) return 0;
    return c.items.reduce((acc, item) => {
      const margin = Math.max(0, (item.mrp || item.rate * 1.15) - item.rate);
      return acc + (margin * item.qty);
    }, 0);
  });

  totalWeightKg = computed(() => {
    const c = this.cart();
    if (!c || !c.items) return 0;
    return c.items.reduce((acc, item) => {
      const wt = item.weightKg || (item.packUnit.includes('25') ? 25 : item.packUnit.includes('15') ? 15 : 10);
      return acc + (wt * item.qty);
    }, 0);
  });

  freeFreightProgress = computed(() => {
    const c = this.cart();
    if (!c) return { achieved: false, needed: 5000, pct: 0 };
    const subtotal = c.subtotal || 0;
    const threshold = 5000;
    if (subtotal >= threshold) {
      return { achieved: true, needed: 0, pct: 100 };
    }
    return {
      achieved: false,
      needed: threshold - subtotal,
      pct: Math.min(100, Math.round((subtotal / threshold) * 100))
    };
  });

  constructor(
    private dataService: DataService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.sub = this.dataService.cart$.subscribe(cartData => {
      this.cart.set(cartData);
      this.isLoading.set(false);
    });

    this.dataService.getFeaturedProducts().subscribe(products => {
      this.featuredStaples.set(products.slice(0, 4));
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
      this.showToast('Wholesale cart cleared');
    });
  }

  addQuickStaple(p: Product): void {
    const qty = p.moq || 1;
    this.dataService.addToCart({
      productId: p.id,
      sku: p.sku,
      nameEn: p.nameEn,
      nameTa: p.nameTa,
      brand: p.brand,
      imageUrl: p.imageUrl,
      packUnit: p.packUnit,
      qty,
      rate: p.wholesaleRate,
      mrp: p.mrp,
      gstSlab: p.gstSlab,
      gstAmount: (qty * p.wholesaleRate * p.gstSlab) / 100,
      lineTotal: qty * p.wholesaleRate,
      tierLabel: p.tiers?.[0]?.label || 'Standard Tier',
      hsn: p.hsn
    }).subscribe(() => {
      this.showToast(`Added ${p.nameEn} (${p.packUnit}) to cart!`);
    });
  }

  checkout(): void {
    const c = this.cart();
    if (!c || c.items.length === 0) {
      this.errorMessage.set('Your cart is empty. Please add items before requesting a dispatch.');
      return;
    }

    this.errorMessage.set(null);
    this.isPlacingOrder.set(true);
    const slotText = this.dispatchSlot() === 'morning'
      ? 'Early Morning Hub Express (06:00 AM - 09:00 AM)'
      : 'Standard Afternoon Dispatch (01:00 PM - 04:00 PM)';

    this.dataService.placeOrder('cart-current', {
      deliveryAddressId: 'addr-01',
      paymentMode: this.paymentMode(),
      dispatchSlot: slotText
    }).subscribe({
      next: (order) => {
        this.isPlacingOrder.set(false);
        this.orderPlacedSuccess.set(order.orderNo);
        setTimeout(() => {
          this.router.navigate(['/orders']);
        }, 1800);
      },
      error: (err) => {
        this.isPlacingOrder.set(false);
        this.errorMessage.set(err?.message || 'Failed to place dispatch order. Please try again.');
      }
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
