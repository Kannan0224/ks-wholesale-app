import { Product, ProductVariant } from './product.model';

export interface CartItem {
  productId: string;
  variantId?: string;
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

/**
 * Resolves the active pack variant (if any) and constructs a CartItem for the given product and quantity.
 */
export function buildCartItemFromProduct(
  product: Product,
  qty: number,
  variant?: ProductVariant
): CartItem {
  const chosen =
    variant ??
    product.variants?.find((v) => v.isDefault) ??
    product.variants?.[0];
  const rate = chosen ? chosen.sellingPrice ?? chosen.wholesaleRate : product.sellingPrice ?? product.wholesaleRate;
  const mrp = chosen ? chosen.mrp : product.mrp;
  const packUnit = chosen ? chosen.packUnit : product.packUnit;
  const sku = chosen ? chosen.sku : product.sku;

  return {
    productId: product.id,
    ...(chosen?.id ? { variantId: chosen.id } : {}),
    sku,
    nameEn: product.nameEn,
    nameTa: product.nameTa || '',
    brand: product.brand,
    imageUrl: product.imageUrl,
    packUnit,
    qty,
    rate,
    mrp,
    gstSlab: product.gstSlab || 0,
    gstAmount: 0,
    lineTotal: Math.round(qty * rate * 100) / 100,
    tierLabel: product.labelText || (product.isSpecialOffer ? 'Merchant Rate' : 'Offer Price'),
    hsn: product.hsn || '',
  };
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
