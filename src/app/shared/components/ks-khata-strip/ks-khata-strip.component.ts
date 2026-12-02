import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IndianCurrencyPipe } from '../../pipes/indian-currency.pipe';
import { KhataAccount } from '../../../core/models/khata.model';

@Component({
  selector: 'app-ks-khata-strip',
  standalone: true,
  imports: [CommonModule, IndianCurrencyPipe],
  templateUrl: './ks-khata-strip.component.html',
  styleUrl: './ks-khata-strip.component.scss'
})
export class KsKhataStripComponent {
  @Input() khata?: KhataAccount | null;
  @Input() compact: boolean = false;

  @Output() payNowClick = new EventEmitter<void>();
  @Output() viewLedgerClick = new EventEmitter<void>();

  get utilization(): number {
    if (!this.khata || !this.khata.creditLimit) return 0;
    return Math.min(100, Math.round((this.khata.outstanding / this.khata.creditLimit) * 100));
  }

  get isOverLimit(): boolean {
    return this.utilization >= 90;
  }
}
