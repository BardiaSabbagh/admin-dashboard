import type { Category, Paginated, Product, ProductRecord } from '@/types';
import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { ApiError, getDb, mutateDb, notFound, respond } from '@/services/mock/db';
import { stockStatus } from '@/features/analytics/services/metrics';
import { matchesSearch, paginate, sortBy } from '@/utils/query';
import type { ProductInput, ProductListParams, ProductSortKey, StockAdjustment } from '../types';

export interface ProductsService {
  list(params: ProductListParams): Promise<Paginated<Product>>;
  get(id: string): Promise<Product>;
  create(input: ProductInput): Promise<Product>;
  update(id: string, input: Partial<ProductInput>): Promise<Product>;
  remove(id: string): Promise<void>;
  adjustStock(id: string, adjustment: StockAdjustment): Promise<Product>;
  brands(): Promise<string[]>;
  categories(): Promise<(Category & { productCount: number })[]>;
  createCategory(name: string): Promise<Category>;
  renameCategory(id: string, name: string): Promise<Category>;
  deleteCategory(id: string): Promise<void>;
}

function withCategory(records: ProductRecord[]): Product[] {
  const names = new Map(getDb().categories.map((c) => [c.id, c.name]));
  return records.map((p) => ({ ...p, categoryName: names.get(p.categoryId) ?? 'Uncategorized' }));
}

const sortValue: Record<ProductSortKey, (p: Product) => string | number> = {
  name: (p) => p.name,
  sku: (p) => p.sku,
  price: (p) => p.price,
  stock: (p) => p.stock,
  createdAt: (p) => p.createdAt,
  categoryName: (p) => p.categoryName,
  brand: (p) => p.brand,
  status: (p) => p.status,
};

function assertUniqueSku(sku: string, excludeId?: string) {
  if (getDb().products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== excludeId)) {
    throw new ApiError('Another product already uses this SKU.', 409, 'sku');
  }
}

function assertCategory(categoryId: string) {
  if (!getDb().categories.some((c) => c.id === categoryId)) throw new ApiError('Selected category does not exist.', 422, 'categoryId');
}

function slugify(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function nextId(prefix: string, ids: string[]) {
  const max = ids.reduce((m, id) => Math.max(m, Number(id.replace(/\D/g, '')) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
}

function maybeNotifyLowStock(product: ProductRecord, previousStock: number) {
  const db = getDb();
  const crossed = previousStock > product.lowStockThreshold && product.stock <= product.lowStockThreshold;
  if (!crossed) return;
  db.notifications.unshift({
    id: `NTF-stock-${product.id}-${Date.now()}`,
    type: 'stock',
    title: product.stock === 0 ? 'Out of stock' : 'Low stock alert',
    message: `${product.name} has ${product.stock} unit${product.stock === 1 ? '' : 's'} left (threshold ${product.lowStockThreshold}).`,
    createdAt: new Date().toISOString(),
    read: false,
    link: `/products/${product.id}`,
  });
}

export const mockProductsService: ProductsService = {
  list: (params) =>
    respond(() => {
      let rows = withCategory(getDb().products).filter((p) => matchesSearch(params.search, [p.name, p.sku, p.brand]));
      if (params.categoryId && params.categoryId !== 'all') rows = rows.filter((p) => p.categoryId === params.categoryId);
      if (params.brand && params.brand !== 'all') rows = rows.filter((p) => p.brand === params.brand);
      if (params.status && params.status !== 'all') rows = rows.filter((p) => p.status === params.status);
      if (params.stockStatus && params.stockStatus !== 'all') rows = rows.filter((p) => stockStatus(p) === params.stockStatus);
      const key = params.sortBy ?? 'createdAt';
      rows = sortBy(rows, sortValue[key], params.sortDir ?? (params.sortBy ? 'asc' : 'desc'));
      return paginate(rows, params.page, params.pageSize);
    }),

  get: (id) =>
    respond(() => {
      const record = getDb().products.find((p) => p.id === id);
      if (!record) notFound('Product', id);
      return withCategory([record])[0] as Product;
    }),

  create: (input) =>
    respond(() =>
      mutateDb((db) => {
        assertUniqueSku(input.sku);
        assertCategory(input.categoryId);
        const now = new Date().toISOString();
        const record: ProductRecord = {
          ...input,
          id: nextId('PRD', db.products.map((p) => p.id)),
          rating: 0,
          reviewCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        db.products.unshift(record);
        return withCategory([record])[0] as Product;
      }),
    ),

  update: (id, input) =>
    respond(() =>
      mutateDb((db) => {
        const record = db.products.find((p) => p.id === id);
        if (!record) notFound('Product', id);
        if (input.sku) assertUniqueSku(input.sku, id);
        if (input.categoryId) assertCategory(input.categoryId);
        const previousStock = record.stock;
        Object.assign(record, input, { updatedAt: new Date().toISOString() });
        maybeNotifyLowStock(record, previousStock);
        return withCategory([record])[0] as Product;
      }),
    ),

  remove: (id) =>
    respond(() =>
      mutateDb((db) => {
        const index = db.products.findIndex((p) => p.id === id);
        if (index === -1) notFound('Product', id);
        const referenced = db.orders.filter((o) => o.items.some((i) => i.productId === id)).length;
        if (referenced > 0) {
          throw new ApiError(
            `This product appears in ${referenced} order${referenced > 1 ? 's' : ''} and cannot be deleted. Set its status to Archived instead.`,
            409,
          );
        }
        db.products.splice(index, 1);
        db.notifications = db.notifications.filter((n) => n.link !== `/products/${id}`);
      }),
    ),

  adjustStock: (id, { delta }) =>
    respond(() =>
      mutateDb((db) => {
        const record = db.products.find((p) => p.id === id);
        if (!record) notFound('Product', id);
        if (!Number.isInteger(delta) || delta === 0) throw new ApiError('Adjustment must be a non-zero whole number.', 422);
        if (record.stock + delta < 0) throw new ApiError(`Cannot remove ${-delta} units — only ${record.stock} in stock.`, 422);
        const previousStock = record.stock;
        record.stock += delta;
        record.updatedAt = new Date().toISOString();
        maybeNotifyLowStock(record, previousStock);
        return withCategory([record])[0] as Product;
      }),
    ),

  brands: () => respond(() => [...new Set(getDb().products.map((p) => p.brand))].sort()),

  categories: () =>
    respond(() =>
      getDb()
        .categories.map((c) => ({ ...c, productCount: getDb().products.filter((p) => p.categoryId === c.id).length }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    ),

  createCategory: (name) =>
    respond(() =>
      mutateDb((db) => {
        const trimmed = name.trim();
        if (trimmed.length < 2) throw new ApiError('Category name must be at least 2 characters.', 422, 'name');
        if (db.categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
          throw new ApiError('A category with this name already exists.', 409, 'name');
        }
        const category: Category = { id: `cat-${slugify(trimmed)}-${Date.now().toString(36)}`, name: trimmed, slug: slugify(trimmed) };
        db.categories.push(category);
        return category;
      }),
    ),

  renameCategory: (id, name) =>
    respond(() =>
      mutateDb((db) => {
        const category = db.categories.find((c) => c.id === id);
        if (!category) notFound('Category', id);
        const trimmed = name.trim();
        if (trimmed.length < 2) throw new ApiError('Category name must be at least 2 characters.', 422, 'name');
        if (db.categories.some((c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase())) {
          throw new ApiError('A category with this name already exists.', 409, 'name');
        }
        category.name = trimmed;
        category.slug = slugify(trimmed);
        return category;
      }),
    ),

  deleteCategory: (id) =>
    respond(() =>
      mutateDb((db) => {
        const count = db.products.filter((p) => p.categoryId === id).length;
        if (count > 0) throw new ApiError(`Move or delete the ${count} product${count > 1 ? 's' : ''} in this category first.`, 409);
        db.categories = db.categories.filter((c) => c.id !== id);
      }),
    ),
};

export const restProductsService: ProductsService = {
  list: (params) => http('get', '/products', { params }),
  get: (id) => http('get', `/products/${id}`),
  create: (input) => http('post', '/products', { data: input }),
  update: (id, input) => http('patch', `/products/${id}`, { data: input }),
  remove: (id) => http('delete', `/products/${id}`),
  adjustStock: (id, adjustment) => http('post', `/products/${id}/stock-adjustments`, { data: adjustment }),
  brands: () => http('get', '/products/brands'),
  categories: () => http('get', '/categories'),
  createCategory: (name) => http('post', '/categories', { data: { name } }),
  renameCategory: (id, name) => http('patch', `/categories/${id}`, { data: { name } }),
  deleteCategory: (id) => http('delete', `/categories/${id}`),
};

export const productsService: ProductsService = env.useMockApi ? mockProductsService : restProductsService;
