import { describe, expect, it } from 'vitest';
import type { Order, Product } from '@/types';
import {
  cancellationRate,
  categoryPerformance,
  computeKpis,
  isRevenueOrder,
  lowStockProducts,
  orderStatusDistribution,
  percentChange,
  periodTotals,
  salesSeries,
  stockStatus,
  topProducts,
} from './metrics';

function order(partial: Partial<Order> & Pick<Order, 'id' | 'createdAt' | 'total'>): Order {
  return {
    userId: 'U1',
    customerName: 'Test',
    customerEmail: 't@example.com',
    items: [{ productId: 'P1', productName: 'Phone', productImage: '', sku: 'S1', quantity: 1, unitPrice: partial.total, totalPrice: partial.total }],
    subtotal: partial.total,
    discount: 0,
    shipping: 0,
    paymentMethod: 'Credit Card',
    paymentStatus: 'Paid',
    orderStatus: 'Delivered',
    shippingAddress: { street: '', city: '', state: '', postalCode: '', country: '' },
    updatedAt: partial.createdAt,
    statusHistory: [],
    ...partial,
  };
}

const range = { from: new Date(2026, 0, 11), to: new Date(2026, 0, 20, 23, 59, 59) };
const orders: Order[] = [
  order({ id: 'A', createdAt: new Date(2026, 0, 12).toISOString(), total: 100, userId: 'U1' }),
  order({ id: 'B', createdAt: new Date(2026, 0, 13).toISOString(), total: 300, userId: 'U2' }),
  order({ id: 'C', createdAt: new Date(2026, 0, 14).toISOString(), total: 999, orderStatus: 'Cancelled', paymentStatus: 'Refunded' }),
  order({ id: 'D', createdAt: new Date(2026, 0, 15).toISOString(), total: 50, orderStatus: 'Pending', paymentStatus: 'Pending' }),
  // previous period (Jan 1–10)
  order({ id: 'E', createdAt: new Date(2026, 0, 5).toISOString(), total: 200 }),
];

describe('revenue rules', () => {
  it('counts only paid, non-cancelled orders as revenue', () => {
    expect(isRevenueOrder({ paymentStatus: 'Paid', orderStatus: 'Delivered' })).toBe(true);
    expect(isRevenueOrder({ paymentStatus: 'Paid', orderStatus: 'Cancelled' })).toBe(false);
    expect(isRevenueOrder({ paymentStatus: 'Refunded', orderStatus: 'Cancelled' })).toBe(false);
    expect(isRevenueOrder({ paymentStatus: 'Pending', orderStatus: 'Pending' })).toBe(false);
  });

  it('computes period totals', () => {
    expect(periodTotals(orders, range)).toEqual({ revenue: 400, orders: 4, customers: 2, averageOrderValue: 200 });
  });

  it('computes KPI changes against the previous period', () => {
    const kpis = computeKpis(orders, range);
    expect(kpis.revenue).toEqual({ current: 400, previous: 200, change: 100 });
    expect(kpis.orders.previous).toBe(1);
  });

  it('handles a zero baseline', () => {
    expect(percentChange(10, 0)).toBeNull();
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(50, 100)).toBe(-50);
  });
});

describe('distributions and series', () => {
  it('builds an order status distribution that sums to 100%', () => {
    const dist = orderStatusDistribution(orders, range);
    expect(dist.find((d) => d.name === 'Delivered')?.value).toBe(2);
    expect(dist.reduce((s, d) => s + d.percent, 0)).toBeCloseTo(100, 1);
    expect(cancellationRate(orders, range)).toBe(25);
  });

  it('buckets revenue by day', () => {
    const series = salesSeries(orders, range, 'day');
    expect(series).toHaveLength(10);
    expect(series.reduce((s, p) => s + p.revenue, 0)).toBe(400);
    expect(series.reduce((s, p) => s + p.orders, 0)).toBe(4);
  });
});

describe('product metrics', () => {
  const products: Product[] = [
    { id: 'P1', name: 'Phone', categoryId: 'c1', categoryName: 'Phones', stock: 3, lowStockThreshold: 5, status: 'Active' } as Product,
    { id: 'P2', name: 'Cable', categoryId: 'c2', categoryName: 'Accessories', stock: 0, lowStockThreshold: 5, status: 'Active' } as Product,
    { id: 'P3', name: 'Old', categoryId: 'c2', categoryName: 'Accessories', stock: 0, lowStockThreshold: 5, status: 'Archived' } as Product,
    { id: 'P4', name: 'Laptop', categoryId: 'c1', categoryName: 'Phones', stock: 50, lowStockThreshold: 5, status: 'Active' } as Product,
  ];

  it('classifies stock status', () => {
    expect(stockStatus({ stock: 0, lowStockThreshold: 5 })).toBe('Out of stock');
    expect(stockStatus({ stock: 5, lowStockThreshold: 5 })).toBe('Low stock');
    expect(stockStatus({ stock: 6, lowStockThreshold: 5 })).toBe('In stock');
  });

  it('lists low-stock products excluding archived ones, most urgent first', () => {
    expect(lowStockProducts(products).map((p) => p.id)).toEqual(['P2', 'P1']);
  });

  it('aggregates top products and categories from revenue orders', () => {
    const top = topProducts(orders, products, range);
    expect(top[0]).toMatchObject({ productId: 'P1', unitsSold: 2, revenue: 400 });
    const cats = categoryPerformance(orders, products, range);
    expect(cats[0]).toMatchObject({ categoryName: 'Phones', revenue: 400, share: 100 });
  });
});
