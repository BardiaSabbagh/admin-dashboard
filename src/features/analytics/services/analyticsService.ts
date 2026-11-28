import type { DateRange, Product } from '@/types';
import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { getDb, respond } from '@/services/mock/db';
import { previousRange } from '@/utils/dateRange';
import type { AnalyticsReport, DashboardOverview, RangeParams } from '../types';
import {
  cancellationRate,
  categoryPerformance,
  comparisonSeries,
  computeKpis,
  customerMetrics,
  lowStockProducts,
  orderStatusDistribution,
  paymentStatusDistribution,
  productSales,
  stockPerformance,
  topProducts,
} from './metrics';

export interface AnalyticsService {
  dashboard(params: RangeParams): Promise<DashboardOverview>;
  report(params: RangeParams): Promise<AnalyticsReport>;
}

function toRange(params: RangeParams): DateRange {
  return { from: new Date(params.from), to: new Date(params.to) };
}

function productsWithCategory(): Product[] {
  const db = getDb();
  const names = new Map(db.categories.map((c) => [c.id, c.name]));
  return db.products.map((p) => ({ ...p, categoryName: names.get(p.categoryId) ?? 'Uncategorized' }));
}

export const mockAnalyticsService: AnalyticsService = {
  dashboard: (params) =>
    respond(() => {
      const { orders } = getDb();
      const products = productsWithCategory();
      const range = toRange(params);
      return {
        kpis: computeKpis(orders, range),
        series: comparisonSeries(orders, range, params.granularity),
        statusDistribution: orderStatusDistribution(orders, range),
        topProducts: topProducts(orders, products, range, 5),
        lowStock: lowStockProducts(products).slice(0, 6),
      };
    }),

  report: (params) =>
    respond(() => {
      const { orders, users } = getDb();
      const products = productsWithCategory();
      const range = toRange(params);
      return {
        kpis: computeKpis(orders, range),
        series: comparisonSeries(orders, range, params.granularity),
        statusDistribution: orderStatusDistribution(orders, range),
        paymentDistribution: paymentStatusDistribution(orders, range),
        cancellationRate: cancellationRate(orders, range),
        previousCancellationRate: cancellationRate(orders, previousRange(range)),
        customers: customerMetrics(users, orders, range, params.granularity),
        productSales: productSales(orders, products, range),
        categories: categoryPerformance(orders, products, range),
        stock: stockPerformance(orders, products, range),
      };
    }),
};

export const restAnalyticsService: AnalyticsService = {
  dashboard: (params) => http('get', '/analytics/dashboard', { params }),
  report: (params) => http('get', '/analytics/report', { params }),
};

export const analyticsService: AnalyticsService = env.useMockApi ? mockAnalyticsService : restAnalyticsService;
