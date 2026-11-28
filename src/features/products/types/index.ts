import type { ListParams, ProductStatus, StockStatus } from '@/types';

export type { Category, Product, ProductStatus, StockStatus } from '@/types';

export type ProductSortKey = 'name' | 'sku' | 'price' | 'stock' | 'createdAt' | 'categoryName' | 'brand' | 'status';

export interface ProductListParams extends ListParams<ProductSortKey> {
  categoryId?: string | 'all';
  brand?: string | 'all';
  status?: ProductStatus | 'all';
  stockStatus?: StockStatus | 'all';
}

export interface ProductInput {
  name: string;
  description: string;
  sku: string;
  categoryId: string;
  brand: string;
  price: number;
  originalPrice: number;
  stock: number;
  lowStockThreshold: number;
  image: string;
  status: ProductStatus;
}

export interface StockAdjustment {
  delta: number;
  reason: string;
}
