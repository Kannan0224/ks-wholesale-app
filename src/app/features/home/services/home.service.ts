import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { Product } from '../../../core/models/product.model';
import { KhataAccount } from '../../../core/models/khata.model';
import { Order } from '../../../core/models/order.model';
import { Cart } from '../../../core/models/cart.model';

@Injectable({
  providedIn: 'root'
})
export class HomeService {
  selectedCategory = signal<string>('All Items');

  constructor(private dataService: DataService) {}

  getKhataAccount(): Observable<KhataAccount> {
    return this.dataService.getKhataAccount();
  }

  getRecentOrder(): Observable<Order> {
    return this.dataService.getOrderDetail('ord-8821');
  }

  getRegularItems(): Observable<Product[]> {
    return this.dataService.getFeaturedProducts();
  }

  reorderOrder(orderId: string): Observable<Cart> {
    return this.dataService.reorderFromOrder(orderId);
  }

  addToCart(product: Product, qty: number): Observable<Cart> {
    return this.dataService.addToCart({
      productId: product.id,
      sku: product.sku,
      nameEn: product.nameEn,
      nameTa: product.nameTa,
      brand: product.brand,
      imageUrl: product.imageUrl,
      packUnit: product.packUnit,
      qty,
      rate: product.wholesaleRate,
      mrp: product.mrp,
      gstSlab: product.gstSlab,
      gstAmount: (qty * product.wholesaleRate * product.gstSlab) / 100,
      lineTotal: qty * product.wholesaleRate,
      tierLabel: 'Tier 1',
      hsn: product.hsn
    });
  }
}
