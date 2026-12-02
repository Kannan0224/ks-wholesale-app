import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { ShopService } from '../../services/shop.service';
import { Product, PriceTier } from '../../../../core/models/product.model';
import { IndianCurrencyPipe } from '../../../../shared/pipes/indian-currency.pipe';
import { TierPricingTableComponent } from '../../components/tier-pricing-table/tier-pricing-table.component';
import { TradeSpecsComponent } from '../../components/trade-specs/trade-specs.component';
import { KsQuantityStepperComponent } from '../../../../shared/components/ks-quantity-stepper/ks-quantity-stepper.component';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    IndianCurrencyPipe,
    TierPricingTableComponent,
    TradeSpecsComponent,
    KsQuantityStepperComponent
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements OnInit {
  product = signal<Product | null>(null);
  selectedQty = signal<number>(2);
  activeImage = signal<string>('');
  relatedProducts = signal<Product[]>([]);
  addedToCartNotification = signal<boolean>(false);

  constructor(
    private shopService: ShopService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const id = params['id'] || 'prod-001';
      this.loadProduct(id);
    });
  }

  loadProduct(id: string): void {
    this.shopService.getProductDetail(id).subscribe({
      next: p => {
        this.product.set(p);
        this.activeImage.set(p.imageUrl);
        this.selectedQty.set(p.moq || 2);
      },
      error: () => {
        // Fallback to prod-001 if id not found
        this.shopService.getProductDetail('prod-001').subscribe(p => {
          this.product.set(p);
          this.activeImage.set(p.imageUrl);
        });
      }
    });

    this.shopService.getProducts({ pageSize: 3 }).subscribe(res => {
      this.relatedProducts.set(res.items.filter(i => i.id !== id));
    });
  }

  get currentRate(): number {
    const p = this.product();
    if (!p) return 0;
    const qty = this.selectedQty();
    const activeTier = p.tiers.find(t => t.maxQty === null ? qty >= t.minQty : qty >= t.minQty && qty <= t.maxQty);
    return activeTier ? activeTier.rate : p.wholesaleRate;
  }

  get subtotal(): number {
    return this.selectedQty() * this.currentRate;
  }

  get currentMargin(): number {
    const p = this.product();
    if (!p) return 0;
    const qty = this.selectedQty();
    const activeTier = p.tiers.find(t => t.maxQty === null ? qty >= t.minQty : qty >= t.minQty && qty <= t.maxQty);
    return activeTier?.margin || p.margin;
  }

  onQtyChange(qty: number): void {
    this.selectedQty.set(qty);
  }

  onTierSelect(minQty: number): void {
    this.selectedQty.set(minQty);
  }

  addToCart(): void {
    const p = this.product();
    if (!p) return;
    this.shopService.addToCart(p, this.selectedQty(), this.currentRate).subscribe(() => {
      this.addedToCartNotification.set(true);
      setTimeout(() => this.addedToCartNotification.set(false), 2500);
    });
  }

  orderViaKhataPo(): void {
    this.addToCart();
    this.router.navigate(['/cart']);
  }
}
