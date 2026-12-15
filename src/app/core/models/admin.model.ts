import { Product, DiscountType, LabelColor, OfferScope, OfferPricingMode } from './product.model';
import { Order, OrderItem, OrderStatus } from './order.model';
import { AccountType, MerchantSummary } from './user.model';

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

export interface AdminProductVariantInput {
  id?: string;
  packUnit: string;
  unitSize?: string;
  sku?: string;
  mrp: number;
  discountType: DiscountType;
  discountValue: number;
  stockQty: number;
  isDefault?: boolean;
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
  variants?: AdminProductVariantInput[];
}

export interface CreateMerchantInput {
  businessName: string;
  ownerName: string;
  phone: string;
  email?: string;
  password?: string;
  address?: string;
  city: string;
  state?: string;
  country?: string;
  pincode?: string;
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

export interface SpecialOffer {
  id: string;
  productId: string;
  productName?: string;
  scope: OfferScope;
  targetId?: string;
  targetLabel?: string;
  pricingMode: OfferPricingMode;
  value: number;
  minQty: number;
  labelText?: string;
  labelColor?: LabelColor;
  active: boolean;
  startsAt?: string;
  endsAt?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfferFilter {
  scope?: 'all' | OfferScope;
  productId?: string;
  targetId?: string;
  activeOnly?: boolean;
  search?: string;
}

export interface CreateOfferInput {
  productId: string;
  scope: OfferScope;
  targetId?: string;
  pricingMode: OfferPricingMode;
  value: number;
  minQty?: number;
  labelText?: string;
  labelColor?: LabelColor;
  active?: boolean;
}

export interface UpdateOfferInput {
  pricingMode?: OfferPricingMode;
  value?: number;
  minQty?: number;
  labelText?: string;
  labelColor?: LabelColor;
  active?: boolean;
}

export interface MerchantProfileResponse {
  merchant: MerchantSummary;
  ledger: MerchantLedgerEntry[];
}
