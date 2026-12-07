import { Product, DiscountType, LabelColor } from './product.model';
import { Order, OrderItem, OrderStatus } from './order.model';
import { AccountType } from './user.model';

export type MerchantStatus = 'active' | 'suspended';
export type LedgerEntryType = 'opening' | 'debt' | 'payment';

export interface MerchantAccount {
  id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  city: string;
  creditLimit: number;
  outstandingDebt: number;
  status: MerchantStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MerchantLedgerEntry {
  id: string;
  merchantId: string;
  type: LedgerEntryType;
  amount: number;
  balanceAfter: number;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface AdminOverview {
  month: string;
  monthlyRevenue: number;
  monthlyOrderCount: number;
  userOrderCount: number;
  userRevenue: number;
  merchantOrderCount: number;
  merchantRevenue: number;
  totalProducts: number;
  lowStockCount: number;
  lowStockProducts: Product[];
  totalMerchants: number;
  totalMerchantDebt: number;
  recentOrders: Order[];
}

export interface AdminProductInput {
  nameEn: string;
  nameTa?: string;
  brand?: string;
  category: string;
  categoryId?: string;
  packUnit: string;
  unitSize?: string;
  sku?: string;
  mrp: number;
  discountType: DiscountType;
  discountValue: number;
  labelText?: string;
  labelColor?: LabelColor;
  imageUrl: string;
  stockQty: number;
  featured?: boolean;
  description?: string;
  gstSlab?: number;
  hsn?: string;
}

export interface CreateMerchantInput {
  businessName: string;
  ownerName: string;
  phone: string;
  city: string;
  creditLimit: number;
  openingDebt: number;
  notes?: string;
}

export interface RecordLedgerInput {
  type: 'debt' | 'payment';
  amount: number;
  note?: string;
}

export interface AdminCreateOrderInput {
  buyerType: AccountType;
  merchantId?: string;
  buyerName?: string;
  buyerPhone?: string;
  city?: string;
  paymentMode: 'upi' | 'cod' | 'debt';
  items: { productId: string; qty: number }[];
}

export interface MerchantFilter {
  search?: string;
  status?: 'all' | 'active' | 'suspended';
}
