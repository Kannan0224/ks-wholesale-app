import { Component, OnInit, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TagModule } from 'primeng/tag';

import { ShopService } from '../../services/shop.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { AuthModalService } from '../../../../core/auth/auth-modal.service';
import { Product, ProductVariant } from '../../../../core/models/product.model';
import { IndianCurrencyPipe } from '../../../../shared/pipes/indian-currency.pipe';
import { KsQuantityStepperComponent } from '../../../../shared/components/ks-quantity-stepper/ks-quantity-stepper.component';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, TagModule, IndianCurrencyPipe, KsQuantityStepperComponent],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
})
export class ProductDetailComponent implements OnInit {
  product = signal<Product | null>(null);
  selectedVariant = signal<ProductVariant | null>(null);
  selectedQty = signal<number>(1);
  activeImage = signal<string>('');
  imageFailed = signal<boolean>(false);
  relatedProducts = signal<Product[]>([]);
  addedToCartNotification = signal<boolean>(false);

  onImageError(): void {
    this.imageFailed.set(true);
  }

  private activeProductId = '';

  constructor(
    public shopService: ShopService,
    private authService: AuthService,
    private authModal: AuthModalService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    effect(() => {
      this.authService.currentUser();
      if (this.activeProductId) {
        this.loadProduct(this.activeProductId);
      }
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const id = params['id'];
      if (id) {
        this.activeProductId = id;
        this.loadProduct(id);
      }
    });
  }

  loadProduct(id: string): void {
    this.shopService.getProductDetail(id).subscribe({
      next: (p) => {
        this.product.set(p);
        const variants = p.variants || [];
        const prevId = this.selectedVariant()?.id;
        const chosen =
          (prevId ? variants.find((v) => v.id === prevId) : undefined) ??
          variants.find((v) => v.isDefault) ??
          variants[0] ??
          null;
        this.selectedVariant.set(chosen);
        this.imageFailed.set(false);
        this.activeImage.set(p.imageUrl);
        this.selectedQty.set(1);
      },
    });

    this.shopService.getProducts({ pageSize: 4 }).subscribe((res) => {
      this.relatedProducts.set(res.items.filter((i) => i.id !== id).slice(0, 3));
    });
  }

  selectVariant(variant: ProductVariant): void {
    this.selectedVariant.set(variant);
    this.selectedQty.set(1);
  }

  get activePackUnit(): string {
    return this.selectedVariant()?.packUnit || this.product()?.packUnit || '';
  }

  get activeMrp(): number {
    return this.selectedVariant()?.mrp ?? this.product()?.mrp ?? 0;
  }

  get activeDiscountPercent(): number {
    return this.selectedVariant()?.discountPercent ?? this.product()?.discountPercent ?? 0;
  }

  get activeStockQty(): number {
    return this.selectedVariant()?.stockQty ?? this.product()?.stockQty ?? 0;
  }

  get activeInStock(): boolean {
    const v = this.selectedVariant();
    return v ? v.inStock : !!this.product()?.inStock;
  }

  get offerPrice(): number {
    return this.selectedVariant()?.sellingPrice ?? this.product()?.sellingPrice ?? 0;
  }

  get savingsPerUnit(): number {
    const mrp = this.activeMrp;
    const offer = this.offerPrice;
    if (mrp <= offer) return 0;
    return Math.round(mrp - offer);
  }

  get subtotal(): number {
    return Math.round(this.selectedQty() * this.offerPrice * 100) / 100;
  }

  onQtyChange(qty: number): void {
    this.selectedQty.set(Math.max(1, qty));
  }

  addToCart(): void {
    const p = this.product();
    if (!p) return;
    this.shopService.addToCart(p, this.selectedQty(), this.selectedVariant() ?? undefined).subscribe(() => {
      this.addedToCartNotification.set(true);
      setTimeout(() => this.addedToCartNotification.set(false), 2500);
    });
  }

  buyNow(): void {
    const p = this.product();
    if (!p) return;
    this.shopService.addToCart(p, this.selectedQty(), this.selectedVariant() ?? undefined).subscribe(() => {
      if (this.authService.isAuthenticated()) {
        this.router.navigate(['/cart']);
      } else {
        this.authModal.open({
          message: `Sign in or sign up to buy ${p.nameEn}.`,
          onSuccess: () => this.router.navigate(['/cart']),
        });
      }
    });
  }
}
