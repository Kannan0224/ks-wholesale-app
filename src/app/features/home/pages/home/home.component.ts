import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { HomeService } from '../../services/home.service';
import { Product } from '../../../../core/models/product.model';
import { KhataAccount } from '../../../../core/models/khata.model';
import { Order } from '../../../../core/models/order.model';

import { CategoryTabsComponent } from '../../components/category-tabs/category-tabs.component';
import { ReorderBannerComponent } from '../../components/reorder-banner/reorder-banner.component';
import { MandiRatesComponent } from '../../components/mandi-rates/mandi-rates.component';
import { KsProductCardComponent } from '../../../../shared/components/ks-product-card/ks-product-card.component';
import { KsKhataStripComponent } from '../../../../shared/components/ks-khata-strip/ks-khata-strip.component';
import { KsDispatchTimerComponent } from '../../../../shared/components/ks-dispatch-timer/ks-dispatch-timer.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    CategoryTabsComponent,
    ReorderBannerComponent,
    MandiRatesComponent,
    KsProductCardComponent,
    KsKhataStripComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  searchQuery: string = '';
  khata = signal<KhataAccount | null>(null);
  recentOrder = signal<Order | null>(null);
  regularItems = signal<Product[]>([]);
  cartQuantities = signal<{ [productId: string]: number }>({
    'prod-001': 1,
    'prod-004': 2
  });

  constructor(
    public homeService: HomeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.homeService.getKhataAccount().subscribe(khata => {
      this.khata.set(khata);
    });

    this.homeService.getRecentOrder().subscribe(order => {
      this.recentOrder.set(order);
    });

    this.homeService.getRegularItems().subscribe(products => {
      this.regularItems.set(products);
    });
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

  onAddToCart(event: { product: Product; qty: number }): void {
    this.cartQuantities.update(q => ({ ...q, [event.product.id]: event.qty }));
    this.homeService.addToCart(event.product, event.qty).subscribe();
  }

  onUpdateQty(event: { product: Product; qty: number }): void {
    this.cartQuantities.update(q => ({ ...q, [event.product.id]: event.qty }));
    this.homeService.addToCart(event.product, event.qty).subscribe();
  }

  onReorder(orderId: string): void {
    this.homeService.reorderOrder(orderId).subscribe(() => {
      this.router.navigate(['/cart']);
    });
  }

  openLedger(): void {
    this.router.navigate(['/credit-ledger']);
  }
}
