import type { Granularity, OrderStatus, PaymentStatus, Product } from '@/types';
import type {
  CategoryPerformance,
  ComparisonPoint,
  CustomerMetrics,
  DistributionEntry,
  Kpis,
  ProductSales,
  StockPerformance,
} from '../services/metrics';

export type { CategoryPerformance, ComparisonPoint, CustomerMetrics, DistributionEntry, Kpis, ProductSales, StockPerformance };

/** Serializable range parameters (ISO strings) so the same contract works over HTTP. */
export interface RangeParams {
  from: string;
  to: string;
  granularity: Granularity;
}

export interface DashboardOverview {
  kpis: Kpis;
  series: ComparisonPoint[];
  statusDistribution: DistributionEntry<OrderStatus>[];
  topProducts: ProductSales[];
  lowStock: Product[];
}

export interface AnalyticsReport {
  kpis: Kpis;
  series: ComparisonPoint[];
  statusDistribution: DistributionEntry<OrderStatus>[];
  paymentDistribution: DistributionEntry<PaymentStatus>[];
  cancellationRate: number;
  previousCancellationRate: number;
  customers: CustomerMetrics;
  productSales: ProductSales[];
  categories: CategoryPerformance[];
  stock: StockPerformance[];
}
