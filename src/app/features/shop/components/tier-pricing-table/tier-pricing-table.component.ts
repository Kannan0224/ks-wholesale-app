import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IndianCurrencyPipe } from '../../../../shared/pipes/indian-currency.pipe';
import { PriceTier } from '../../../../core/models/product.model';

@Component({
  selector: 'app-tier-pricing-table',
  standalone: true,
  imports: [CommonModule, IndianCurrencyPipe],
  templateUrl: './tier-pricing-table.component.html',
  styleUrl: './tier-pricing-table.component.scss'
})
export class TierPricingTableComponent {
  @Input({ required: true }) tiers: PriceTier[] = [];
  @Input() selectedQty: number = 1;
  @Input() unit: string = 'Bag';

  @Output() tierSelect = new EventEmitter<number>();

  isTierActive(tier: PriceTier): boolean {
    if (tier.maxQty === null) {
      return this.selectedQty >= tier.minQty;
    }
    return this.selectedQty >= tier.minQty && this.selectedQty <= tier.maxQty;
  }
}
