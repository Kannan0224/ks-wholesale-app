import { Component, OnDestroy, OnInit, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';

import { HomeService } from '../../services/home.service';
import { DataService } from '../../../../core/services/data.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { AuthModalService } from '../../../../core/auth/auth-modal.service';
import { Product, ProductVariant } from '../../../../core/models/product.model';

import { CategoryTabsComponent } from '../../components/category-tabs/category-tabs.component';
import { KsProductCardComponent } from '../../../../shared/components/ks-product-card/ks-product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    TagModule,
    CategoryTabsComponent,
    KsProductCardComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit, OnDestroy {
  searchQuery = '';
  featuredProducts = signal<Product[]>([]);
  cartQuantities = signal<{ [productId: string]: number }>({});
  private cartSub?: Subscription;
  private initialized = false;

  constructor(
    public homeService: HomeService,
    public authService: AuthService,
    private authModal: AuthModalService,
    private dataService: DataService,
    private router: Router
  ) {
    effect(() => {
      this.authService.currentUser();
      if (this.initialized) {
        this.loadFeatured();
      }
    });
  }

  ngOnInit(): void {
    this.initialized = true;
    this.cartSub = this.dataService.cart$.subscribe((cart) => {
      const map: { [id: string]: number } = {};
      for (const item of cart.items) {
        if (item.variantId) {
          map[`${item.productId}::${item.variantId}`] = item.qty;
        } else {
          map[item.productId] = item.qty;
        }
      }
      this.cartQuantities.set(map);
    });

    this.loadFeatured();
  }

  loadFeatured(): void {
    this.homeService.getFeaturedProducts().subscribe({
      next: (products) => this.featuredProducts.set(products),
    });
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
  }

  onCategorySelect(category: string): void {
    this.homeService.selectedCategory.set(category);
    this.router.navigate(['/shop'], { queryParams: { cat: category } });
  }

  onSearch(): void {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/shop'], { queryParams: { q: this.searchQuery.trim() } });
    }
  }

  onAddToCart(event: { product: Product; variant?: ProductVariant; qty: number }): void {
    this.homeService.addToCart(event.product, event.qty, event.variant).subscribe();
  }

  onUpdateQty(event: { product: Product; variant?: ProductVariant; qty: number }): void {
    this.homeService.updateCartQty(event.product.id, event.qty, event.variant?.id).subscribe();
  }

  onBuyNow(event: { product: Product; variant?: ProductVariant }): void {
    const { product, variant } = event;
    const key = variant?.id ? `${product.id}::${variant.id}` : product.id;
    const qty = this.cartQuantities()[key] || 0;
    const ensureInCart$ = qty === 0 ? this.homeService.addToCart(product, 1, variant) : null;
    const goCheckout = () => {
      if (this.authService.isAuthenticated()) {
        this.router.navigate(['/cart']);
      } else {
        this.authModal.open({
          message: `Sign in or sign up to buy ${product.nameEn}.`,
          onSuccess: () => this.router.navigate(['/cart']),
        });
      }
    };
    if (ensureInCart$) {
      ensureInCart$.subscribe(() => goCheckout());
    } else {
      goCheckout();
    }
  }
}
