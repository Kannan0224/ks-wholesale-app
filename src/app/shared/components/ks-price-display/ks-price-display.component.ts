import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { IndianCurrencyPipe } from '../../pipes/indian-currency.pipe';

@Component({
  selector: 'app-ks-price-display',
  standalone: true,
  imports: [CommonModule, TagModule, IndianCurrencyPipe],
  templateUrl: './ks-price-display.component.html',
  styleUrl: './ks-price-display.component.scss',
})
export class KsPriceDisplayComponent {
  @Input({ required: true }) offerPrice!: number;
  @Input() mrp?: number;
  @Input() discountPercent: number = 0;
  @Input() unit?: string;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';

  get savingsAmount(): number {
    if (!this.mrp || this.mrp <= this.offerPrice) return 0;
    return Math.round(this.mrp - this.offerPrice);
  }

  get computedDiscountPct(): number {
    if (this.discountPercent > 0) return this.discountPercent;
    if (!this.mrp || this.mrp <= this.offerPrice) return 0;
    return Math.round(((this.mrp - this.offerPrice) / this.mrp) * 100);
  }
}
