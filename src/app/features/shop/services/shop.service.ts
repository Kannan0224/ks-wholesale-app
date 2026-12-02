import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DataService } from '../../../core/services/data.service';
import { Product, ProductFilter, ProductPage } from '../../../core/models/product.model';
import { Cart } from '../../../core/models/cart.model';

@Injectable({
  providedIn: 'root'
})
export class ShopService {
  constructor(private dataService: DataService) {}

  getProducts(filters?: ProductFilter): Observable<ProductPage> {
    return this.dataService.getProducts(filters);
  }

  getProductDetail(id: string): Observable<Product> {
    return this.dataService.getProductDetail(id);
  }

  addToCart(product: Product, qty: number, customRate?: number, tierLabel?: string): Observable<Cart> {
    const rate = customRate || product.wholesaleRate;
    return this.dataService.addToCart({
      productId: product.id,
      sku: product.sku,
      nameEn: product.nameEn,
      nameTa: product.nameTa,
      brand: product.brand,
      imageUrl: product.imageUrl,
      packUnit: product.packUnit,
      qty,
      rate,
      mrp: product.mrp,
      gstSlab: product.gstSlab,
      gstAmount: (qty * rate * product.gstSlab) / 100,
      lineTotal: qty * rate,
      tierLabel: tierLabel || 'Standard Tier',
      hsn: product.hsn
    });
  }

  toggleFavourite(productId: string): Observable<void> {
    return this.dataService.toggleFavourite(productId);
  }
}
