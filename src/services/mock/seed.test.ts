import { describe, expect, it } from 'vitest';
import { generateSeed } from './seed';
import { isRevenueOrder, userAggregates } from '@/features/analytics/services/metrics';
import { round2 } from './money';

const ANCHOR = new Date('2026-11-28T18:00:00');
const db = generateSeed(ANCHOR);

describe('seed data', () => {
  it('meets the minimum dataset sizes', () => {
    expect(db.users.length).toBeGreaterThanOrEqual(30);
    expect(db.products.length).toBeGreaterThanOrEqual(30);
    expect(db.orders.length).toBeGreaterThanOrEqual(50);
    expect(db.categories.length).toBeGreaterThanOrEqual(8);
    const oldest = new Date(db.orders[0]!.createdAt);
    const months = (ANCHOR.getTime() - oldest.getTime()) / (30 * 86_400_000);
    expect(months).toBeGreaterThanOrEqual(12);
  });

  it('is deterministic for the same seed and anchor', () => {
    const again = generateSeed(ANCHOR);
    expect(again.orders.map((o) => o.id + o.total)).toEqual(db.orders.map((o) => o.id + o.total));
    expect(again.users.map((u) => u.email)).toEqual(db.users.map((u) => u.email));
  });

  it('only references existing users and products', () => {
    const userIds = new Set(db.users.map((u) => u.id));
    const productIds = new Set(db.products.map((p) => p.id));
    for (const order of db.orders) {
      expect(userIds.has(order.userId)).toBe(true);
      for (const item of order.items) expect(productIds.has(item.productId)).toBe(true);
    }
  });

  it('has unique emails, SKUs and ids', () => {
    expect(new Set(db.users.map((u) => u.email)).size).toBe(db.users.length);
    expect(new Set(db.products.map((p) => p.sku)).size).toBe(db.products.length);
    expect(new Set(db.orders.map((o) => o.id)).size).toBe(db.orders.length);
  });

  it('has internally consistent order totals', () => {
    for (const o of db.orders) {
      const subtotal = round2(o.items.reduce((s, i) => s + i.totalPrice, 0));
      expect(o.subtotal).toBe(subtotal);
      expect(o.total).toBe(round2(o.subtotal - o.discount + o.shipping));
      for (const i of o.items) expect(i.totalPrice).toBe(round2(i.unitPrice * i.quantity));
      expect(o.items.length).toBeGreaterThan(0);
    }
  });

  it('places orders only after the customer registered', () => {
    const users = new Map(db.users.map((u) => [u.id, u]));
    for (const o of db.orders) {
      expect(new Date(o.createdAt).getTime()).toBeGreaterThanOrEqual(new Date(users.get(o.userId)!.registrationDate).getTime() - 86_400_000);
    }
  });

  it('keeps status history consistent with the current status', () => {
    for (const o of db.orders) {
      expect(o.statusHistory[0]?.status).toBe('Pending');
      expect(o.statusHistory[o.statusHistory.length - 1]?.status).toBe(o.orderStatus);
      if (o.orderStatus === 'Cancelled') expect(['Refunded', 'Failed']).toContain(o.paymentStatus);
      if (['Processing', 'Shipped', 'Delivered'].includes(o.orderStatus)) expect(o.paymentStatus).toBe('Paid');
    }
  });

  it('derives customer aggregates that match the orders dataset', () => {
    const agg = userAggregates(db.orders);
    const totalOrders = [...agg.values()].reduce((s, a) => s + a.totalOrders, 0);
    expect(totalOrders).toBe(db.orders.length);
    const spent = round2([...agg.values()].reduce((s, a) => s + a.totalSpent, 0));
    const revenue = round2(db.orders.filter(isRevenueOrder).reduce((s, o) => s + o.total, 0));
    expect(spent).toBeCloseTo(revenue, 1);
  });

  it('includes some low-stock and out-of-stock products', () => {
    expect(db.products.some((p) => p.stock === 0)).toBe(true);
    expect(db.products.some((p) => p.stock > 0 && p.stock <= p.lowStockThreshold)).toBe(true);
  });
});
