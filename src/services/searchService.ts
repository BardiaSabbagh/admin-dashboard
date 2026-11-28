import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { getDb, respond } from '@/services/mock/db';
import { matchesSearch } from '@/utils/query';

export type SearchResultType = 'user' | 'order' | 'product';

export interface SearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  subtitle: string;
  link: string;
  image?: string;
}

export interface GlobalSearchResults {
  users: SearchResult[];
  orders: SearchResult[];
  products: SearchResult[];
}

export interface SearchService {
  global(query: string, limit?: number): Promise<GlobalSearchResults>;
}

export const mockSearchService: SearchService = {
  global: (query, limit = 5) =>
    respond(() => {
      const db = getDb();
      const q = query.trim();
      if (q.length < 2) return { users: [], orders: [], products: [] };
      return {
        users: db.users
          .filter((u) => matchesSearch(q, [`${u.firstName} ${u.lastName}`, u.email, u.phone, u.id]))
          .slice(0, limit)
          .map((u) => ({ type: 'user', id: u.id, title: `${u.firstName} ${u.lastName}`, subtitle: `${u.email} · ${u.role}`, link: `/users/${u.id}` })),
        orders: [...db.orders]
          .reverse()
          .filter((o) => matchesSearch(q, [o.id, o.customerName, o.customerEmail]))
          .slice(0, limit)
          .map((o) => ({ type: 'order', id: o.id, title: o.id, subtitle: `${o.customerName} · ${o.orderStatus}`, link: `/orders/${o.id}` })),
        products: db.products
          .filter((p) => matchesSearch(q, [p.name, p.sku, p.brand]))
          .slice(0, limit)
          .map((p) => ({ type: 'product', id: p.id, title: p.name, subtitle: `${p.sku} · ${p.stock} in stock`, link: `/products/${p.id}`, image: p.image })),
      };
    }, 120),
};

export const restSearchService: SearchService = {
  global: (query, limit) => http('get', '/search', { params: { q: query, limit } }),
};

export const searchService: SearchService = env.useMockApi ? mockSearchService : restSearchService;
