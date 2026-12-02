// src/app/core/models/order.model.ts
export type OrderStatus =
  | 'confirmed' | 'packed' | 'dispatched' | 'out-for-delivery' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  sku: string;
  nameEn: string;
  nameTa: string;
  hsn: string;
  packUnit: string;
  qty: number;
  rate: number;
  gstSlab: number;
  gstAmount: number;
  lineTotal: number;
  batchNo?: string;
  expiryDate?: string;
}

export interface TrackingStep {
  label: string;
  status: 'completed' | 'active' | 'pending';
  timestamp?: string;
  note?: string;
}

export interface Driver {
  name: string;
  mobile: string;
  vehicleNo: string;
}

export interface DeliveryAddress {
  id: string;
  label: string;
  storeName: string;
  doorNo: string;
  street: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  landmark?: string;
  gstin?: string;
  lat?: number;
  lng?: number;
}

export interface Order {
  id: string;
  orderNo: string;
  status: OrderStatus;
  placedAt: string;
  expectedDelivery: string;
  deliveredAt?: string;
  items: OrderItem[];
  subtotal: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  freight: number;
  total: number;
  paymentMode: 'khata' | 'upi' | 'neft' | 'cod';
  deliveryAddress: DeliveryAddress;
  hubRoute: string;
  dispatchSlot: string;
  tracking: TrackingStep[];
  driver?: Driver;
  gstInvoiceNo?: string;
  ewayBillNo?: string;
}

export interface OrderFilter {
  status?: OrderStatus | 'all' | 'active' | 'delivered';
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface OrderPage {
  items: Order[];
  total: number;
  page: number;
  pageSize: number;
  totalGmv?: number;
  pendingDispatch?: number;
}
