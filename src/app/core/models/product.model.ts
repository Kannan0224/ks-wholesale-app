export type DiscountType = 'none' | 'percent' | 'flat';
export type LabelColor = 'saffron' | 'emerald' | 'crimson' | 'navy' | 'purple';
export type OfferScope = 'global_user' | 'global_merchant' | 'specific_merchant' | 'specific_user';
export type OfferPricingMode = 'fixed_price' | 'percent' | 'flat';

export interface Category {
  id: string;
  slug: string;
  label: string;
  icon?: string;
  sortOrder: number;
}

export interface PriceTier {
  label: string;
  minQty: number;
  maxQty: number | null;
  rate: number;
  margin: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductCategory {
  id: string;
  labelEn: string;
  labelTa: string;
  icon: string;
}

export interface ProductVariant {
  id: string;
  packUnit: string;
  unitSize?: string;
  sku: string;
  mrp: number;
  sellingPrice: number;
  wholesaleRate: number;
  discountType: DiscountType;
  discountValue: number;
  discountPercent: number;
  stockQty: number;
  inStock: boolean;
  isDefault: boolean;
  baseSellingPrice?: number;
}

export interface Product {
  id: string;
  sku: string;
  nameEn: string;
  nameTa?: string;
  brand: string;
  category: string;
  categoryId: string;
  packUnit: string;
  unitSize?: string;
  mrp: number;
  sellingPrice: number;
  wholesaleRate: number; // Synced with sellingPrice
  discountType: DiscountType;
  discountValue: number;
  discountPercent: number;
  labelText?: string;
  labelColor?: LabelColor;
  imageUrl: string;
  stockQty: number;
  inStock: boolean;
  featured: boolean;
  description?: string;
  gstSlab: number;
  hsn?: string;
  variants?: ProductVariant[];
  baseSellingPrice?: number;
  appliedOfferScope?: OfferScope;
  isSpecialOffer?: boolean;
  isFavourite?: boolean;
  netWeight?: number;
  moq?: number;
  margin?: number;
  specs?: ProductSpec[];
  tiers?: PriceTier[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductFilter {
  category?: string;
  search?: string;
  inStockOnly?: boolean;
  featured?: boolean;
  sortBy?: 'popular' | 'price-asc' | 'price-desc' | 'discount';
  page?: number;
  pageSize?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
}
