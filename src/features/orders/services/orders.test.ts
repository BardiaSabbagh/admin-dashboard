import { beforeEach, describe, expect, it } from 'vitest';
import { generateSeed } from '@/services/mock/seed';
import { getDb, setDbForTesting } from '@/services/mock/db';
import { allowedTransitions, paymentAfterCancel, transitionError } from './orderWorkflow';
import { mockOrdersService as orders } from './ordersService';

beforeEach(() => setDbForTesting(generateSeed(new Date('2026-11-28T18:00:00'))));

describe('order workflow rules', () => {
  it('allows only forward transitions', () => {
    expect(transitionError({ orderStatus: 'Delivered', paymentStatus: 'Paid' }, 'Pending')).toMatch(/Cannot change/);
    expect(transitionError({ orderStatus: 'Shipped', paymentStatus: 'Paid' }, 'Cancelled')).toMatch(/Cannot change/);
    expect(transitionError({ orderStatus: 'Pending', paymentStatus: 'Paid' }, 'Processing')).toBeNull();
  });

  it('requires payment before fulfilment', () => {
    expect(allowedTransitions({ orderStatus: 'Pending', paymentStatus: 'Pending' })).toEqual(['Cancelled']);
    expect(transitionError({ orderStatus: 'Pending', paymentStatus: 'Pending' }, 'Processing')).toMatch(/Payment must be captured/);
  });

  it('refunds paid orders on cancellation', () => {
    expect(paymentAfterCancel('Paid')).toBe('Refunded');
    expect(paymentAfterCancel('Pending')).toBe('Failed');
  });
});

describe('orders service', () => {
  it('filters by status, payment and search, and paginates', async () => {
    const delivered = await orders.list({ orderStatus: 'Delivered', pageSize: 5 });
    expect(delivered.data).toHaveLength(5);
    expect(delivered.data.every((o) => o.orderStatus === 'Delivered')).toBe(true);
    const target = getDb().orders[10]!;
    const byId = await orders.list({ search: target.id });
    expect(byId.data.map((o) => o.id)).toContain(target.id);
    const byPayment = await orders.list({ paymentStatus: 'Refunded', pageSize: 1000 });
    expect(byPayment.data.every((o) => o.paymentStatus === 'Refunded')).toBe(true);
  });

  it('sorts by total ascending', async () => {
    const res = await orders.list({ sortBy: 'total', sortDir: 'asc', pageSize: 20 });
    const totals = res.data.map((o) => o.total);
    expect(totals).toEqual([...totals].sort((a, b) => a - b));
  });

  it('records status changes in history and rejects invalid transitions', async () => {
    const pending = getDb().orders.find((o) => o.orderStatus === 'Pending' && o.paymentStatus === 'Paid')!;
    const updated = await orders.updateStatus(pending.id, { status: 'Processing', changedBy: 'Tester', note: 'Picked' });
    expect(updated.orderStatus).toBe('Processing');
    expect(updated.statusHistory.at(-1)).toMatchObject({ status: 'Processing', changedBy: 'Tester', note: 'Picked' });
    await expect(orders.updateStatus(pending.id, { status: 'Pending', changedBy: 'Tester' })).rejects.toThrow(/Cannot change/);
  });

  it('restocks items and refunds payment when a paid order is cancelled', async () => {
    const db = getDb();
    const order = db.orders.find((o) => o.orderStatus === 'Processing' && o.paymentStatus === 'Paid')!;
    const item = order.items[0]!;
    const before = db.products.find((p) => p.id === item.productId)!.stock;
    const updated = await orders.updateStatus(order.id, { status: 'Cancelled', changedBy: 'Tester' });
    expect(updated.paymentStatus).toBe('Refunded');
    expect(getDb().products.find((p) => p.id === item.productId)!.stock).toBe(before + item.quantity);
  });

  it('returns a 404 error for unknown orders', async () => {
    await expect(orders.get('ORD-0')).rejects.toMatchObject({ status: 404 });
  });
});
