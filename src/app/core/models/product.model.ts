// src/app/core/models/product.model.ts
export interface PriceTier {
  label: string;
  minQty: number;
  maxQty: number | null;
  rate: number;
  margin?: number;
}

export interface MandiTrend {
  marketName: string;
  currentRate: string;
  direction: 'up' | 'down' | 'stable';
  changePercent: string;
}

export interface ProductSpec {
  fssaiLicNo?: string;
  origin?: string;
  shelfLife?: string;
  grainType?: string;
  moisture?: string;
  broken?: string;
  hsn?: string;
  gstSlab?: number;
}

export type ProductCategory =
  | 'all'
  | 'rice-grains' | 'edible-oils' | 'pulses-dals' | 'spices'
  | 'packaged-foods' | 'beverages' | 'personal-care' | 'household'
  | 'dairy' | 'salt-sugar';

export interface Product {
  id: string;
  sku: string;
  hsn: string;
  brand: string;
  nameEn: string;
  nameTa: string;
  category: ProductCategory;
  subCategory?: string;
  packUnit: string;
  caseSize?: string;
  netWeight?: number;
  weightUnit?: 'kg' | 'g' | 'ml' | 'l' | 'pcs';
  mrp: number;
  wholesaleRate: number; // Tier 1 rate
  gstSlab: number;
  inStock: boolean;
  stockQty: number;
  stockBay?: string;
  reorderPoint?: number;
  margin: number;
  imageUrl: string;
  imageUrls?: string[];
  hub?: string;
  tiers: PriceTier[];
  specs?: ProductSpec;
  relatedIds?: string[];
  isFavourite?: boolean;
  moq?: number; // minimum order quantity
  description?: string;
  mandiPriceTrend?: MandiTrend;
}

export interface ProductFilter {
  category?: ProductCategory | string;
  brand?: string;
  inStock?: boolean;
  inStockOnly?: boolean;
  search?: string;
  sortBy?: 'popular' | 'price-asc' | 'price-desc' | 'margin';
  page?: number;
  pageSize?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  categories?: string[];
}
