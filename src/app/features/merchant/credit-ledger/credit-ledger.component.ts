import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DataService } from '../../../core/services/data.service';
import { KhataAccount } from '../../../core/models/khata.model';
import { IndianCurrencyPipe } from '../../../shared/pipes/indian-currency.pipe';

@Component({
  selector: 'app-credit-ledger',
  standalone: true,
  imports: [CommonModule, RouterModule, IndianCurrencyPipe],
  templateUrl: './credit-ledger.component.html',
  styleUrl: './credit-ledger.component.scss'
})
export class CreditLedgerComponent implements OnInit {
  khata = signal<KhataAccount | null>(null);
  isLoading = signal<boolean>(true);
  isPaying = signal<boolean>(false);
  paySuccess = signal<boolean>(false);

  constructor(private dataService: DataService) {}

  ngOnInit(): void {
    this.loadKhata();
  }

  loadKhata(): void {
    this.isLoading.set(true);
    this.dataService.getKhataAccount().subscribe({
      next: (k) => {
        this.khata.set(k);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  clearDues(): void {
    const k = this.khata();
    if (!k) return;
    this.isPaying.set(true);
    this.dataService.clearDues({
      amount: k.nextDueAmount,
      paymentMode: 'upi',
      reference: `UPI-${Date.now().toString().slice(-6)}`
    }).subscribe({
      next: () => {
        this.isPaying.set(false);
        this.paySuccess.set(true);
        this.loadKhata();
        setTimeout(() => this.paySuccess.set(false), 3000);
      },
      error: () => {
        this.isPaying.set(false);
      }
    });
  }
}
