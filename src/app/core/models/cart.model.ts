export interface CartItem {
  productId: string;
  sku: string;
  nameEn: string;
  nameTa: string;
  brand: string;
  imageUrl: string;
  packUnit: string;
  packBadge?: string;
  weightKg?: number;
  unitNote?: string;
  qty: number;
  rate: number;         // applied tier rate
  mrp: number;
  gstSlab: number;
  gstAmount: number;    // qty * rate * gstSlab / 100
  lineTotal: number;    // qty * rate
  tierLabel: string;
  hsn: string;
}

export interface HsnSummary {
  hsn: string;
  label: string;
  total: number;
}

export interface Cart {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  deliveryFreight: number;
  total: number;
  khataAvailable: number;
  khataUtilizationPct: number;
  grossWeightKg?: number;
  hsnBreakdowns?: HsnSummary[];
}
