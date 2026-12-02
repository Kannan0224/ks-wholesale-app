import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IndianCurrencyPipe } from '../../../../shared/pipes/indian-currency.pipe';
import { Order } from '../../../../core/models/order.model';

@Component({
  selector: 'app-reorder-banner',
  standalone: true,
  imports: [CommonModule, IndianCurrencyPipe],
  templateUrl: './reorder-banner.component.html',
  styleUrl: './reorder-banner.component.scss'
})
export class ReorderBannerComponent {
  @Input() order?: Order | null;
  @Output() reorder = new EventEmitter<string>();
}
