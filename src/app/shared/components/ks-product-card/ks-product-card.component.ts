import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Product } from '../../../core/models/product.model';
import { KsPriceDisplayComponent } from '../ks-price-display/ks-price-display.component';
import { KsQuantityStepperComponent } from '../ks-quantity-stepper/ks-quantity-stepper.component';

@Component({
  selector: 'app-ks-product-card',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    KsPriceDisplayComponent,
    KsQuantityStepperComponent
  ],
  templateUrl: './ks-product-card.component.html',
  styleUrl: './ks-product-card.component.scss'
})
export class KsProductCardComponent {
  @Input({ required: true }) product!: Product;
  @Input() cartQty: number = 0;

  @Output() addToCart = new EventEmitter<{ product: Product; qty: number }>();
  @Output() updateQty = new EventEmitter<{ product: Product; qty: number }>();
  @Output() toggleFavourite = new EventEmitter<Product>();

  onStepperChange(qty: number): void {
    this.cartQty = qty;
    this.updateQty.emit({ product: this.product, qty });
  }

  onAddClick(event: Event): void {
    event.stopPropagation();
    const qty = Math.max(this.product.moq || 1, 1);
    this.cartQty = qty;
    this.addToCart.emit({ product: this.product, qty });
  }

  onFavClick(event: Event): void {
    event.stopPropagation();
    this.product.isFavourite = !this.product.isFavourite;
    this.toggleFavourite.emit(this.product);
  }
}
