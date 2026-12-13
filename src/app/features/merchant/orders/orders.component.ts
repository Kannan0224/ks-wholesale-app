import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { DataService } from '../../../core/services/data.service';
import { Order, OrderStatus } from '../../../core/models/order.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterModule, TagModule, IndianCurrencyPipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
})
export class OrdersComponent implements OnInit {
  orders = signal<Order[]>([]);
  isLoading = signal<boolean>(true);
  activeTab = signal<'all' | 'active' | 'delivered'>('all');
  selectedOrder = signal<Order | null>(null);

  constructor(
    private dataService: DataService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading.set(true);
    this.dataService.getOrders({ status: this.activeTab() }).subscribe({
      next: (page) => {
        this.orders.set(page.items || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  filterTab(tab: 'all' | 'active' | 'delivered'): void {
    this.activeTab.set(tab);
    this.loadOrders();
  }

  reorder(order: Order): void {
    this.dataService.reorderFromOrder(order.id).subscribe(() => {
      this.router.navigate(['/cart']);
    });
  }

  openOrderDetail(order: Order): void {
    this.selectedOrder.set(order);
  }

  closeDetail(): void {
    this.selectedOrder.set(null);
  }

  getStatusClass(status: OrderStatus): string {
    switch (status) {
      case 'placed':
      case 'confirmed':
        return 'status-confirmed';
      case 'packed':
      case 'dispatched':
        return 'status-transit';
      case 'delivered':
        return 'status-delivered';
      case 'cancelled':
        return 'status-cancelled';
      default:
        return '';
    }
  }

  getStatusSeverity(status: OrderStatus): 'info' | 'warn' | 'success' | 'danger' | 'secondary' {
    switch (status) {
      case 'placed':
      case 'confirmed':
        return 'info';
      case 'packed':
      case 'dispatched':
        return 'warn';
      case 'delivered':
        return 'success';
      case 'cancelled':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  getStatusLabel(status: OrderStatus): string {
    switch (status) {
      case 'placed':
        return 'Order Placed';
      case 'confirmed':
        return 'Confirmed';
      case 'packed':
        return 'Packed';
      case 'dispatched':
        return 'Dispatched';
      case 'delivered':
        return 'Delivered';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  }
}
