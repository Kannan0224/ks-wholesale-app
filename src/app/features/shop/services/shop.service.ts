import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { Product, ProductFilter, ProductPage } from '../../../core/models/product.model';
import { Cart } from '../../../core/models/cart.model';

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

  addToCart(product: Product, qty: number): Observable<Cart> {
    const rate = product.sellingPrice ?? product.wholesaleRate;
    return this.dataService.addToCart({
      productId: product.id,
      sku: product.sku,
      nameEn: product.nameEn,
      nameTa: product.nameTa || '',
      brand: product.brand,
      imageUrl: product.imageUrl,
      packUnit: product.packUnit,
      qty,
      rate,
      mrp: product.mrp,
      gstSlab: product.gstSlab || 0,
      gstAmount: 0,
      lineTotal: qty * rate,
      tierLabel: 'Offer Price',
      hsn: product.hsn || '',
    });
  }

  updateCartQty(productId: string, qty: number): Observable<Cart> {
    return this.dataService.updateCartItem(productId, qty);
  }

  toggleFavourite(productId: string): Observable<void> {
    return this.dataService.toggleFavourite(productId);
  }
}
