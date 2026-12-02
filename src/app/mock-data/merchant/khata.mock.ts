import { KhataAccount } from '../../core/models/khata.model';

export const MOCK_KHATA: KhataAccount = {
  accountId: 'KH-TN-4819',
  storeId: 'usr-mer-001',
  storeName: 'Sri Murugan Provisions & Stores',
  creditLimit: 200000,
  availableCredit: 57150,
  outstanding: 142850,
  nextDueDate: '2026-10-26',
  nextDueAmount: 64200,
  utilizationPct: 71.4,
  status: 'active',
  currentCycle: {
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    openingBalance: 45000,
    closingBalance: 142850,
    totalDebits: 147850,
    totalCredits: 0,
    totalPayments: 50000,
    dueDate: '2026-10-26',
    status: 'active'
  },
  transactions: [
    {
      id: 'tx-104',
      date: '2026-10-22',
      type: 'debit',
      description: 'Order Dispatch Invoice #KS-ORD-8821',
      orderNo: 'KS-ORD-8821',
      amount: 23115,
      balance: 142850,
      invoiceNo: 'KS/INV/26-27/04192'
    },
    {
      id: 'tx-103',
      date: '2026-10-18',
      type: 'debit',
      description: 'Order Delivered Invoice #KS-ORD-8742',
      orderNo: 'KS-ORD-8742',
      amount: 17418,
      balance: 119735,
      invoiceNo: 'KS/INV/26-27/03980'
    },
    {
      id: 'tx-102',
      date: '2026-10-15',
      type: 'payment',
      description: 'UPI Settlement via PhonePe Business (Txn #UPI-99214)',
      amount: 50000,
      balance: 102317
    },
    {
      id: 'tx-101',
      date: '2026-10-10',
      type: 'debit',
      description: 'Order Delivered Invoice #KS-ORD-8510',
      orderNo: 'KS-ORD-8510',
      amount: 107317,
      balance: 152317,
      invoiceNo: 'KS/INV/26-27/03650'
    }
  ]
};
