// src/app/core/models/khata.model.ts
export type TransactionType = 'debit' | 'credit' | 'payment';

export interface KhataTransaction {
  id: string;
  date: string;
  type: TransactionType;
  description: string;
  orderNo?: string;
  amount: number;
  balance: number;
  invoiceNo?: string;
}

export interface KhataCycle {
  startDate: string;
  endDate: string;
  openingBalance: number;
  closingBalance: number;
  totalDebits: number;
  totalCredits: number;
  totalPayments: number;
  dueDate: string;
  status: 'active' | 'due' | 'overdue' | 'settled';
}

export interface KhataAccount {
  accountId: string;
  storeId: string;
  storeName: string;
  creditLimit: number;
  availableCredit: number;
  outstanding: number;
  nextDueDate: string;
  nextDueAmount: number;
  utilizationPct: number;
  currentCycle: KhataCycle;
  transactions: KhataTransaction[];
  status: 'active' | 'suspended' | 'hold';
}

export interface ClearDuesRequest {
  amount: number;
  paymentMode: 'upi' | 'neft' | 'rtgs' | 'cash';
  reference?: string;
}
