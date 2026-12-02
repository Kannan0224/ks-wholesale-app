import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductSpec } from '../../../../core/models/product.model';

@Component({
  selector: 'app-trade-specs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './trade-specs.component.html',
  styleUrl: './trade-specs.component.scss'
})
export class TradeSpecsComponent {
  @Input() specs?: ProductSpec;
  @Input() brand: string = '';
}
