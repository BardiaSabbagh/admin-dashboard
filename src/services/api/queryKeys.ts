import type { QueryClient } from '@tanstack/react-query';

export const queryKeys = {
  users: {
    all: ['users'] as const,
    list: (params: object) => ['users', 'list', params] as const,
    detail: (id: string) => ['users', 'detail', id] as const,
  },
  orders: {
    all: ['orders'] as const,
    list: (params: object) => ['orders', 'list', params] as const,
    detail: (id: string) => ['orders', 'detail', id] as const,
  },
  products: {
    all: ['products'] as const,
    list: (params: object) => ['products', 'list', params] as const,
    detail: (id: string) => ['products', 'detail', id] as const,
    brands: ['products', 'brands'] as const,
    categories: ['products', 'categories'] as const,
  },
  analytics: {
    all: ['analytics'] as const,
    dashboard: (params: object) => ['analytics', 'dashboard', params] as const,
    report: (params: object) => ['analytics', 'report', params] as const,
  },
  notifications: ['notifications'] as const,
  settings: ['settings'] as const,
  search: (q: string) => ['search', q] as const,
};

type Domain = 'users' | 'orders' | 'products';

/**
 * Data is interconnected (orders drive user totals, analytics and stock), so a mutation
 * invalidates every dependent cache rather than a single list.
 */
export function invalidateDomain(client: QueryClient, ...domains: Domain[]) {
  const roots = new Set<string>(['analytics', 'notifications', 'search', ...domains]);
  if (domains.includes('orders')) {
    roots.add('users');
    roots.add('products');
  }
  if (domains.includes('users')) roots.add('orders');
  return Promise.all([...roots].map((root) => client.invalidateQueries({ queryKey: [root] })));
}
