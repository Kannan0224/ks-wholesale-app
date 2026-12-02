import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { ShopService } from '../../services/shop.service';
import { Product } from '../../../../core/models/product.model';
import { KsProductCardComponent } from '../../../../shared/components/ks-product-card/ks-product-card.component';
import { KsSkeletonComponent } from '../../../../shared/components/ks-skeleton/ks-skeleton.component';

@Component({
  selector: 'app-shop-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    KsProductCardComponent,
    KsSkeletonComponent
  ],
  templateUrl: './shop-list.component.html',
  styleUrl: './shop-list.component.scss'
})
export class ShopListComponent implements OnInit {
  searchQuery: string = '';
  selectedCategory: string = 'All Staples';
  sortBy: 'popular' | 'price-asc' | 'price-desc' | 'margin' = 'popular';
  loading = signal<boolean>(false);
  products = signal<Product[]>([]);
  totalCount = signal<number>(0);
  currentPage = signal<number>(1);
  pageSize: number = 8;
  showFiltersModal: boolean = false;
  inStockOnly: boolean = false;

  cartQuantities = signal<{ [productId: string]: number }>({});

  categories = [
    { id: 'all', label: 'All Staples' },
    { id: 'rice-grains', label: 'Rice & Flours' },
    { id: 'edible-oils', label: 'Edible Oils' },
    { id: 'pulses-dals', label: 'Pulses & Dals' },
    { id: 'salt-sugar', label: 'Salt & Spices' },
    { id: 'beverages', label: 'FMCG & Beverages' },
    { id: 'household', label: 'Cleaning & Laundry' }
  ];

  constructor(
    private shopService: ShopService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['q']) this.searchQuery = params['q'];
      if (params['cat']) this.selectedCategory = params['cat'];
      this.loadProducts();
    });
  }

  loadProducts(): void {
    this.loading.set(true);
    const catQuery = this.selectedCategory === 'All Staples' ? '' : this.selectedCategory;
    this.shopService.getProducts({
      search: this.searchQuery,
      category: catQuery,
      inStockOnly: this.inStockOnly,
      sortBy: this.sortBy,
      page: this.currentPage(),
      pageSize: this.pageSize
    }).subscribe({
      next: res => {
        this.products.set(res.items);
        this.totalCount.set(res.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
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

  onAddToCart(event: { product: Product; qty: number }): void {
    this.cartQuantities.update(q => ({ ...q, [event.product.id]: event.qty }));
    this.shopService.addToCart(event.product, event.qty).subscribe();
  }

  onUpdateQty(event: { product: Product; qty: number }): void {
    this.cartQuantities.update(q => ({ ...q, [event.product.id]: event.qty }));
    this.shopService.addToCart(event.product, event.qty).subscribe();
  }

  goToPage(p: number): void {
    this.currentPage.set(p);
    this.loadProducts();
  }
}
