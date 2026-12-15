import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { Product, ProductVariant } from '../../../core/models/product.model';
import { buildCartItemFromProduct, Cart } from '../../../core/models/cart.model';

@Injectable({
  providedIn: 'root',
})
export class HomeService {
  selectedCategory = signal<string>('All Items');

  constructor(private dataService: DataService) {}

  getFeaturedProducts(): Observable<Product[]> {
    return this.dataService.getFeaturedProducts();
  }

  addToCart(product: Product, qty: number, variant?: ProductVariant): Observable<Cart> {
    return this.dataService.addToCart(buildCartItemFromProduct(product, qty, variant));
  }

  updateCartQty(productId: string, qty: number, variantId?: string): Observable<Cart> {
    return this.dataService.updateCartItem(productId, qty, variantId);
  }
}
