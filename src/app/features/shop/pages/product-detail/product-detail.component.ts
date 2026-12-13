import { Component, OnInit, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TagModule } from 'primeng/tag';

import { ShopService } from '../../services/shop.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { AuthModalService } from '../../../../core/auth/auth-modal.service';
import { Product } from '../../../../core/models/product.model';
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
        this.imageFailed.set(false);
        this.activeImage.set(p.imageUrl);
        this.selectedQty.set(1);
      },
    });

    this.shopService.getProducts({ pageSize: 4 }).subscribe((res) => {
      this.relatedProducts.set(res.items.filter((i) => i.id !== id).slice(0, 3));
    });
  }

  get offerPrice(): number {
    return this.product()?.sellingPrice || 0;
  }

  get savingsPerUnit(): number {
    const p = this.product();
    if (!p || p.mrp <= p.sellingPrice) return 0;
    return Math.round(p.mrp - p.sellingPrice);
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
    this.shopService.addToCart(p, this.selectedQty()).subscribe(() => {
      this.addedToCartNotification.set(true);
      setTimeout(() => this.addedToCartNotification.set(false), 2500);
    });
  }

  buyNow(): void {
    const p = this.product();
    if (!p) return;
    this.shopService.addToCart(p, this.selectedQty()).subscribe(() => {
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
