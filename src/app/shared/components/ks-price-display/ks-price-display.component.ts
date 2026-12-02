import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IndianCurrencyPipe } from '../../pipes/indian-currency.pipe';

@Component({
  selector: 'app-ks-price-display',
  standalone: true,
  imports: [CommonModule, IndianCurrencyPipe],
  templateUrl: './ks-price-display.component.html',
  styleUrl: './ks-price-display.component.scss'
})
export class KsPriceDisplayComponent {
  @Input({ required: true }) wholesalePrice!: number;
  @Input() mrp?: number;
  @Input() gstPercent: number = 0;
  @Input() marginPercent?: number;
  @Input() unit?: string;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
}
