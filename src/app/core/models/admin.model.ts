// src/app/core/models/admin.model.ts
export interface KpiMetric {
  label: string;
  value: number | string;
  unit?: string;
  change?: number;     // % change vs yesterday
  status?: 'up' | 'down' | 'neutral';
}

export interface StockAlert {
  productId: string;
  sku: string;
  nameEn: string;
  category: string;
  currentStock: number;
  reorderPoint: number;
  unit: string;
}

export interface TurnoverData {
  labels: string[];         // e.g. ['Mon', 'Tue', ...]
  staples: number[];
  oils: number[];
  fmcg: number[];
}

export interface KycDocuments {
  shopPhotoUrl?: string;
  gstCertificateUrl?: string;
  panCardUrl?: string;
  fssaiLicenseUrl?: string;
  electricityBillUrl?: string;
  tradeLicenseUrl?: string;
}

export interface RetailerAccount {
  id: string;
  storeName: string;
  ownerName: string;
  mobile?: string;
  email?: string;
  category?: string;              // e.g. "Kirana & Provisions", "Departmental", "Supermarket"
  city: string;
  address?: string;
  hub?: string;
  gstin?: string;
  gstStatus?: 'verified' | 'unregistered' | 'pending';
  fssaiNumber?: string;
  panNumber?: string;
  creditLimit: number;
  outstanding: number;
  requestedCreditLimit?: number;  // Limit requested during registration
  lastOrderDate?: string;
  status: 'active' | 'pending' | 'suspended' | 'rejected' | 'follow_up_needed';
  khataStatus: 'clear' | 'due' | 'overdue';
  appliedDate?: string;
  documents?: KycDocuments;
  adminRemarks?: string;          // Rejection or audit notes
  followUpQuestion?: string;      // Specific inquiry sent to the merchant
  historyNotes?: { date: string; author: string; text: string; type: 'approval' | 'rejection' | 'follow_up' | 'note' }[];
}

export interface AdminDashboard {
  kpis: KpiMetric[];
  stockAlerts: StockAlert[];
  nearExpiryAlerts: StockAlert[];
  turnoverData: TurnoverData;
  topRetailers: RetailerAccount[];
  pendingKyc: number;
  activeRoutes: number;
}

export interface Consignment {
  id: string;
  orderNo: string;
  retailer: string;
  gstin?: string;
  route: string;
  status: 'pending' | 'packed' | 'weighing' | 'dispatched' | 'delivered' | 'cancelled';
  itemCount: number;
  totalWeight: number;
  value: number;
  khataStatus: 'clear' | 'due' | 'overdue';
  gstInvoiceNo?: string;
  ewayBillNo?: string;
  driver?: string;
  vehicle?: string;
  placedAt: string;
  expectedDelivery: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  hsn: string;
  nameEn: string;
  nameTa?: string;
  brand: string;
  category: string;
  stockQty: number;
  stockBay: string;
  batchNo: string;
  expiryDate: string;
  mrp: number;
  wholesaleRate: number;
  marketPrice?: number;        // Live Mandi / Market Benchmark Price
  packUnit?: string;          // e.g. "25 kg Bag", "15 L Tin", "1 kg Pack"
  packagingType?: 'bag' | 'tin' | 'pack' | 'box' | 'pouch' | 'can';
  weightValue?: number;       // e.g. 25, 15, 10, 500
  weightUnit?: 'kg' | 'L' | 'g' | 'pcs';
  moq?: number;               // Minimum Order Quantity in units/cases
  caseSize?: string;          // e.g. "1 x 25 kg Bag", "12 Tins / Crate"
  margin?: number;            // Auto-calculated profit margin %
  imageUrl?: string;          // Product image
  gstSlab: number;
  reorderPoint: number;
  status: 'active' | 'draft' | 'discontinued';
}

export interface InventoryFilter {
  search?: string;
  category?: string;
  brand?: string;
  status?: 'active' | 'draft' | 'discontinued';
  page?: number;
  pageSize?: number;
}

export interface InventoryPage {
  items: InventoryItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RetailerFilter {
  search?: string;
  status?: 'all' | 'active' | 'pending' | 'suspended' | 'rejected' | 'follow_up_needed';
  city?: string;
  page?: number;
  pageSize?: number;
}

export interface RetailerPage {
  items: RetailerAccount[];
  total: number;
  page: number;
  pageSize: number;
}
