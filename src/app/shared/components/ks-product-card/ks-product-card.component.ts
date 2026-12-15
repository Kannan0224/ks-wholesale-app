import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { Product, ProductVariant } from '../../../core/models/product.model';
import { KsPriceDisplayComponent } from '../ks-price-display/ks-price-display.component';
import { KsQuantityStepperComponent } from '../ks-quantity-stepper/ks-quantity-stepper.component';

@Component({
  selector: 'app-ks-product-card',
  standalone: true,
  imports: [CommonModule, RouterModule, TagModule, KsPriceDisplayComponent, KsQuantityStepperComponent],
  templateUrl: './ks-product-card.component.html',
  styleUrl: './ks-product-card.component.scss',
})
export class KsProductCardComponent implements OnChanges {
  @Input({ required: true }) product!: Product;
  @Input() cartQty = 0;
  @Input() cartQuantities: Record<string, number> = {};

  @Output() addToCart = new EventEmitter<{ product: Product; variant?: ProductVariant; qty: number }>();
  @Output() updateQty = new EventEmitter<{ product: Product; variant?: ProductVariant; qty: number }>();
  @Output() buyNow = new EventEmitter<{ product: Product; variant?: ProductVariant }>();
  @Output() toggleFavourite = new EventEmitter<Product>();

  imageFailed = false;
  selectedVariant: ProductVariant | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['product']) {
      this.imageFailed = false;
      const variants = this.product?.variants || [];
      const prevId = this.selectedVariant?.id;
      this.selectedVariant =
        (prevId ? variants.find((v) => v.id === prevId) : undefined) ??
        variants.find((v) => v.isDefault) ??
        variants[0] ??
        null;
    }
  }

  get activePackUnit(): string {
    return this.selectedVariant?.packUnit ?? this.product.packUnit;
  }

  get activePrice(): number {
    return this.selectedVariant?.sellingPrice ?? this.product.sellingPrice;
  }

  get activeMrp(): number {
    return this.selectedVariant?.mrp ?? this.product.mrp;
  }

  get activeDiscountPercent(): number {
    return this.selectedVariant?.discountPercent ?? this.product.discountPercent;
  }

  get activeInStock(): boolean {
    return this.selectedVariant ? this.selectedVariant.inStock : this.product.inStock;
  }

  get resolvedCartQty(): number {
    if (this.selectedVariant?.id) {
      return this.cartQuantities[`${this.product.id}::${this.selectedVariant.id}`] || 0;
    }
    return this.cartQuantities[this.product.id] ?? this.cartQty;
  }

  selectVariant(event: Event, variant: ProductVariant): void {
    event.stopPropagation();
    this.selectedVariant = variant;
  }

  onImageError(): void {
    this.imageFailed = true;
  }

  onStepperChange(qty: number): void {
    this.cartQty = qty;
    this.updateQty.emit({ product: this.product, variant: this.selectedVariant ?? undefined, qty });
  }

  onAddClick(event: Event): void {
    event.stopPropagation();
    this.cartQty = 1;
    this.addToCart.emit({ product: this.product, variant: this.selectedVariant ?? undefined, qty: 1 });
  }

  onBuyNowClick(event: Event): void {
    event.stopPropagation();
    this.buyNow.emit({ product: this.product, variant: this.selectedVariant ?? undefined });
  }

  onFavClick(event: Event): void {
    event.stopPropagation();
    this.product.isFavourite = !this.product.isFavourite;
    this.toggleFavourite.emit(this.product);
  }
}
