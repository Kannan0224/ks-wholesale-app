import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { Product } from '../../../core/models/product.model';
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

  @Output() addToCart = new EventEmitter<{ product: Product; qty: number }>();
  @Output() updateQty = new EventEmitter<{ product: Product; qty: number }>();
  @Output() buyNow = new EventEmitter<Product>();
  @Output() toggleFavourite = new EventEmitter<Product>();

  imageFailed = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['product']) {
      this.imageFailed = false;
    }
  }

  onImageError(): void {
    this.imageFailed = true;
  }

  onStepperChange(qty: number): void {
    this.cartQty = qty;
    this.updateQty.emit({ product: this.product, qty });
  }

  onAddClick(event: Event): void {
    event.stopPropagation();
    this.cartQty = 1;
    this.addToCart.emit({ product: this.product, qty: 1 });
  }

  onBuyNowClick(event: Event): void {
    event.stopPropagation();
    this.buyNow.emit(this.product);
  }

  onFavClick(event: Event): void {
    event.stopPropagation();
    this.product.isFavourite = !this.product.isFavourite;
    this.toggleFavourite.emit(this.product);
  }
}
