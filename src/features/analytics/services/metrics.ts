/**
 * Pure business-logic functions that derive every statistic in the app from the shared
 * orders / users / products datasets. Used by the mock API (and unit tested directly).
 *
 * Revenue rule: an order contributes revenue only when it is Paid and not Cancelled.
 * Refunded, failed and pending payments never count as revenue.
 */
import type {
  DateRange,
  Granularity,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductRecord,
  SalesDataPoint,
  StockStatus,
  UserRecord,
} from '@/types';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/types';
import { bucketLabel, bucketStart, enumerateBuckets, isWithin, previousRange } from '@/utils/dateRange';
import { round2 } from '@/services/mock/money';

export function isRevenueOrder(order: Pick<Order, 'paymentStatus' | 'orderStatus'>) {
  return order.paymentStatus === 'Paid' && order.orderStatus !== 'Cancelled';
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

export function ordersInRange(orders: Order[], range: DateRange) {
  return orders.filter((o) => isWithin(o.createdAt, range));
}

export function sumRevenue(orders: Order[]) {
  return round2(orders.reduce((sum, o) => (isRevenueOrder(o) ? sum + o.total : sum), 0));
}

export interface PeriodTotals {
  revenue: number;
  orders: number;
  customers: number;
  averageOrderValue: number;
}

export function periodTotals(orders: Order[], range: DateRange): PeriodTotals {
  const inRange = ordersInRange(orders, range);
  const paid = inRange.filter(isRevenueOrder);
  const revenue = sumRevenue(paid);
  return {
    revenue,
    orders: inRange.length,
    customers: new Set(inRange.map((o) => o.userId)).size,
    averageOrderValue: paid.length ? round2(revenue / paid.length) : 0,
  };
}

export interface KpiValue {
  current: number;
  previous: number;
  change: number | null;
}

export type Kpis = Record<keyof PeriodTotals, KpiValue>;

export function computeKpis(orders: Order[], range: DateRange): Kpis {
  const current = periodTotals(orders, range);
  const previous = periodTotals(orders, previousRange(range));
  const kpi = (key: keyof PeriodTotals): KpiValue => ({
    current: current[key],
    previous: previous[key],
    change: percentChange(current[key], previous[key]),
  });
  return {
    revenue: kpi('revenue'),
    orders: kpi('orders'),
    customers: kpi('customers'),
    averageOrderValue: kpi('averageOrderValue'),
  };
}

/** Time series of revenue / orders / unique customers bucketed by granularity. */
export function salesSeries(orders: Order[], range: DateRange, granularity: Granularity): SalesDataPoint[] {
  const buckets = enumerateBuckets(range, granularity);
  const index = new Map<number, { revenue: number; orders: number; customers: Set<string> }>();
  for (const b of buckets) index.set(b.getTime(), { revenue: 0, orders: 0, customers: new Set() });
  for (const order of ordersInRange(orders, range)) {
    const key = bucketStart(new Date(order.createdAt), granularity).getTime();
    const bucket = index.get(key);
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.customers.add(order.userId);
    if (isRevenueOrder(order)) bucket.revenue += order.total;
  }
  return buckets.map((b) => {
    const v = index.get(b.getTime());
    return {
      date: b.toISOString(),
      label: bucketLabel(b, granularity),
      revenue: round2(v?.revenue ?? 0),
      orders: v?.orders ?? 0,
      customers: v?.customers.size ?? 0,
    };
  });
}

export interface ComparisonPoint extends SalesDataPoint {
  previousRevenue: number;
  previousOrders: number;
}

/** Current-period series with the preceding period aligned bucket-by-bucket. */
export function comparisonSeries(orders: Order[], range: DateRange, granularity: Granularity): ComparisonPoint[] {
  const current = salesSeries(orders, range, granularity);
  const previous = salesSeries(orders, previousRange(range), granularity);
  const offset = previous.length - current.length;
  return current.map((point, i) => {
    const prev = previous[i + offset];
    return { ...point, previousRevenue: prev?.revenue ?? 0, previousOrders: prev?.orders ?? 0 };
  });
}

export interface DistributionEntry<T extends string> {
  name: T;
  value: number;
  percent: number;
}

function distribution<T extends string>(keys: readonly T[], values: T[]): DistributionEntry<T>[] {
  const total = values.length;
  return keys.map((name) => {
    const value = values.filter((v) => v === name).length;
    return { name, value, percent: total ? round2((value / total) * 100) : 0 };
  });
}

export function orderStatusDistribution(orders: Order[], range: DateRange): DistributionEntry<OrderStatus>[] {
  return distribution(ORDER_STATUSES, ordersInRange(orders, range).map((o) => o.orderStatus));
}

export function paymentStatusDistribution(orders: Order[], range: DateRange): DistributionEntry<PaymentStatus>[] {
  return distribution(PAYMENT_STATUSES, ordersInRange(orders, range).map((o) => o.paymentStatus));
}

export function cancellationRate(orders: Order[], range: DateRange) {
  const inRange = ordersInRange(orders, range);
  if (!inRange.length) return 0;
  return round2((inRange.filter((o) => o.orderStatus === 'Cancelled').length / inRange.length) * 100);
}

export interface ProductSales {
  productId: string;
  name: string;
  image: string;
  categoryId: string;
  categoryName: string;
  unitsSold: number;
  revenue: number;
}

/** Units and revenue per product, counting only revenue orders. */
export function productSales(orders: Order[], products: Product[], range: DateRange): ProductSales[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const totals = new Map<string, ProductSales>();
  for (const order of ordersInRange(orders, range)) {
    if (!isRevenueOrder(order)) continue;
    for (const item of order.items) {
      const product = byId.get(item.productId);
      const entry = totals.get(item.productId) ?? {
        productId: item.productId,
        name: product?.name ?? item.productName,
        image: product?.image ?? item.productImage,
        categoryId: product?.categoryId ?? '',
        categoryName: product?.categoryName ?? 'Unknown',
        unitsSold: 0,
        revenue: 0,
      };
      entry.unitsSold += item.quantity;
      entry.revenue = round2(entry.revenue + item.totalPrice);
      totals.set(item.productId, entry);
    }
  }
  return [...totals.values()].sort((a, b) => b.revenue - a.revenue);
}

export function topProducts(orders: Order[], products: Product[], range: DateRange, limit = 5) {
  return productSales(orders, products, range)
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
    .slice(0, limit);
}

export interface CategoryPerformance {
  categoryId: string;
  categoryName: string;
  unitsSold: number;
  revenue: number;
  share: number;
}

export function categoryPerformance(orders: Order[], products: Product[], range: DateRange): CategoryPerformance[] {
  const sales = productSales(orders, products, range);
  const total = sales.reduce((s, p) => s + p.revenue, 0);
  const map = new Map<string, CategoryPerformance>();
  for (const s of sales) {
    const entry = map.get(s.categoryId) ?? { categoryId: s.categoryId, categoryName: s.categoryName, unitsSold: 0, revenue: 0, share: 0 };
    entry.unitsSold += s.unitsSold;
    entry.revenue = round2(entry.revenue + s.revenue);
    map.set(s.categoryId, entry);
  }
  return [...map.values()]
    .map((c) => ({ ...c, share: total ? round2((c.revenue / total) * 100) : 0 }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function stockStatus(product: Pick<ProductRecord, 'stock' | 'lowStockThreshold'>): StockStatus {
  if (product.stock <= 0) return 'Out of stock';
  if (product.stock <= product.lowStockThreshold) return 'Low stock';
  return 'In stock';
}

export function lowStockProducts<T extends Pick<ProductRecord, 'stock' | 'lowStockThreshold' | 'status'>>(products: T[]) {
  return products
    .filter((p) => p.status !== 'Archived' && p.stock <= p.lowStockThreshold)
    .sort((a, b) => a.stock / Math.max(1, a.lowStockThreshold) - b.stock / Math.max(1, b.lowStockThreshold));
}

export interface StockPerformance {
  productId: string;
  name: string;
  categoryName: string;
  stock: number;
  unitsSold: number;
  /** Estimated days until stock runs out at the period's sales velocity (null = no sales). */
  daysOfCover: number | null;
  status: StockStatus;
}

export function stockPerformance(orders: Order[], products: Product[], range: DateRange): StockPerformance[] {
  const days = Math.max(1, Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000));
  const sales = new Map(productSales(orders, products, range).map((s) => [s.productId, s.unitsSold]));
  return products
    .filter((p) => p.status !== 'Archived')
    .map((p) => {
      const unitsSold = sales.get(p.id) ?? 0;
      const velocity = unitsSold / days;
      return {
        productId: p.id,
        name: p.name,
        categoryName: p.categoryName,
        stock: p.stock,
        unitsSold,
        daysOfCover: velocity > 0 ? Math.round(p.stock / velocity) : null,
        status: stockStatus(p),
      };
    })
    .sort((a, b) => (a.daysOfCover ?? Infinity) - (b.daysOfCover ?? Infinity));
}

export interface CustomerMetrics {
  totalCustomers: number;
  newCustomers: number;
  newCustomersPrevious: number;
  activeCustomers: number;
  returningCustomers: number;
  growth: { date: string; label: string; total: number; new: number }[];
  spending: { date: string; label: string; averageSpend: number; buyers: number }[];
}

export function customerMetrics(
  users: UserRecord[],
  orders: Order[],
  range: DateRange,
  granularity: Granularity,
): CustomerMetrics {
  const customers = users.filter((u) => u.role === 'Customer');
  const prev = previousRange(range);
  const inRange = ordersInRange(orders, range);
  const buyers = new Set(inRange.map((o) => o.userId));
  const firstOrder = new Map<string, number>();
  for (const o of orders) {
    const t = new Date(o.createdAt).getTime();
    const existing = firstOrder.get(o.userId);
    if (existing === undefined || t < existing) firstOrder.set(o.userId, t);
  }
  const returning = [...buyers].filter((id) => (firstOrder.get(id) ?? Infinity) < range.from.getTime()).length;

  const buckets = enumerateBuckets(range, granularity);
  const growth = buckets.map((b, i) => {
    const next = buckets[i + 1]?.getTime() ?? range.to.getTime() + 1;
    const total = customers.filter((c) => new Date(c.registrationDate).getTime() < next).length;
    const added = customers.filter((c) => {
      const t = new Date(c.registrationDate).getTime();
      return t >= Math.max(b.getTime(), range.from.getTime()) && t < next;
    }).length;
    return { date: b.toISOString(), label: bucketLabel(b, granularity), total, new: added };
  });

  const spending = salesSeries(orders, range, granularity).map((p) => ({
    date: p.date,
    label: p.label,
    buyers: p.customers,
    averageSpend: p.customers ? round2(p.revenue / p.customers) : 0,
  }));

  return {
    totalCustomers: customers.filter((c) => new Date(c.registrationDate).getTime() <= range.to.getTime()).length,
    newCustomers: customers.filter((c) => isWithin(c.registrationDate, range)).length,
    newCustomersPrevious: customers.filter((c) => isWithin(c.registrationDate, prev)).length,
    activeCustomers: buyers.size,
    returningCustomers: returning,
    growth,
    spending,
  };
}

/** Per-user aggregates (order count = all orders; spent = revenue orders only). */
export function userAggregates(orders: Order[]) {
  const map = new Map<string, { totalOrders: number; totalSpent: number }>();
  for (const o of orders) {
    const entry = map.get(o.userId) ?? { totalOrders: 0, totalSpent: 0 };
    entry.totalOrders += 1;
    if (isRevenueOrder(o)) entry.totalSpent = round2(entry.totalSpent + o.total);
    map.set(o.userId, entry);
  }
  return map;
}
