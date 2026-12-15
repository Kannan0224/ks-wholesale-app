import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { Product, ProductFilter, ProductPage, ProductVariant } from '../../../core/models/product.model';
import { buildCartItemFromProduct, Cart } from '../../../core/models/cart.model';

@Injectable({
  providedIn: 'root',
})
export class ShopService {
  constructor(private dataService: DataService) {}

  getProducts(filters?: ProductFilter): Observable<ProductPage> {
    return this.dataService.getProducts(filters);
  }

  getProductDetail(id: string): Observable<Product> {
    return this.dataService.getProductDetail(id);
  }

  addToCart(product: Product, qty: number, variant?: ProductVariant): Observable<Cart> {
    return this.dataService.addToCart(buildCartItemFromProduct(product, qty, variant));
  }

  updateCartQty(productId: string, qty: number, variantId?: string): Observable<Cart> {
    return this.dataService.updateCartItem(productId, qty, variantId);
  }

  toggleFavourite(productId: string): Observable<void> {
    return this.dataService.toggleFavourite(productId);
  }
}
