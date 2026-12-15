import { Component, OnDestroy, OnInit, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';

import { ShopService } from '../../services/shop.service';
import { DataService } from '../../../../core/services/data.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { AuthModalService } from '../../../../core/auth/auth-modal.service';
import { Category, Product, ProductVariant } from '../../../../core/models/product.model';
import { KsProductCardComponent } from '../../../../shared/components/ks-product-card/ks-product-card.component';
import { KsSkeletonComponent } from '../../../../shared/components/ks-skeleton/ks-skeleton.component';

@Component({
  selector: 'app-shop-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    SelectModule,
    TagModule,
    KsProductCardComponent,
    KsSkeletonComponent,
  ],
  templateUrl: './shop-list.component.html',
  styleUrl: './shop-list.component.scss',
})
export class ShopListComponent implements OnInit, OnDestroy {
  searchQuery = '';
  selectedCategory = 'All Items';
  sortBy: 'popular' | 'price-asc' | 'price-desc' | 'discount' = 'popular';
  readonly sortOptions = [
    { label: 'Featured & Latest', value: 'popular' },
    { label: 'Price: Low to High', value: 'price-asc' },
    { label: 'Price: High to Low', value: 'price-desc' },
    { label: 'Highest Discount %', value: 'discount' },
  ];
  loading = signal<boolean>(false);
  products = signal<Product[]>([]);
  totalCount = signal<number>(0);
  currentPage = signal<number>(1);
  pageSize = 20;
  inStockOnly = false;

  cartQuantities = signal<{ [productId: string]: number }>({});
  private cartSub?: Subscription;
  private initialized = false;

  categories = signal<Category[]>([{ id: 'all', slug: 'all', label: 'All Items', sortOrder: 0 }]);

  constructor(
    private shopService: ShopService,
    private dataService: DataService,
    private authService: AuthService,
    private authModal: AuthModalService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    effect(() => {
      this.authService.currentUser();
      if (this.initialized) {
        this.loadProducts();
      }
    });
  }

  ngOnInit(): void {
    this.initialized = true;
    this.dataService.getCategories().subscribe({
      next: (items) => {
        this.categories.set([{ id: 'all', slug: 'all', label: 'All Items', sortOrder: 0 }, ...items]);
      },
    });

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

    this.route.queryParams.subscribe((params) => {
      this.searchQuery = params['q'] || '';
      if (params['cat']) {
        this.selectedCategory = params['cat'];
      }
      this.loadProducts();
    });
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
  }

  loadProducts(): void {
    this.loading.set(true);
    const catQuery =
      this.selectedCategory === 'All Items' || this.selectedCategory === 'All Staples'
        ? ''
        : this.selectedCategory;
    this.shopService
      .getProducts({
        search: this.searchQuery,
        category: catQuery,
        inStockOnly: this.inStockOnly,
        sortBy: this.sortBy,
        page: this.currentPage(),
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.products.set(res.items);
          this.totalCount.set(res.total);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  onCategorySelect(label: string): void {
    this.selectedCategory = label;
    this.currentPage.set(1);
    this.loadProducts();
  }

  onSearch(): void {
    this.currentPage.set(1);
    this.loadProducts();
  }

  onSortChange(): void {
    this.loadProducts();
  }

  onAddToCart(event: { product: Product; variant?: ProductVariant; qty: number }): void {
    this.shopService.addToCart(event.product, event.qty, event.variant).subscribe();
  }

  onUpdateQty(event: { product: Product; variant?: ProductVariant; qty: number }): void {
    this.shopService.updateCartQty(event.product.id, event.qty, event.variant?.id).subscribe();
  }

  onBuyNow(event: { product: Product; variant?: ProductVariant }): void {
    const { product, variant } = event;
    const key = variant?.id ? `${product.id}::${variant.id}` : product.id;
    const qty = this.cartQuantities()[key] || 0;
    const ensureInCart$ = qty === 0 ? this.shopService.addToCart(product, 1, variant) : null;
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

  goToPage(p: number): void {
    if (p < 1) return;
    this.currentPage.set(p);
    this.loadProducts();
  }
}
