import { AccountType } from './user.model';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  variantId?: string;
  sku: string;
  nameEn: string;
  imageUrl: string;
  packUnit: string;
  qty: number;
  mrp: number;
  unitPrice: number;
  lineTotal: number;
}

export interface DeliveryAddress {
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  pincode: string;
}

export interface Order {
  id: string;
  orderNo: string;
  userId?: string;
  merchantId?: string;
  buyerName: string;
  buyerPhone: string;
  buyerType: AccountType;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  discountTotal: number;
  total: number;
  paymentMode: 'upi' | 'cod' | 'debt';
  status: OrderStatus;
  deliveryAddress: DeliveryAddress;
  dispatchSlot: string;
  monthKey: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MonthlyOrderSummary {
  month: string;
  totalOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
  userOrders: number;
  userRevenue: number;
  merchantOrders: number;
  merchantRevenue: number;
}

export interface OrderFilter {
  month?: string;
  buyerType?: 'all' | 'user' | 'merchant';
  status?: string;
  search?: string;
}

export interface OrderPage {
  items: Order[];
  total: number;
  summary?: MonthlyOrderSummary;
}
