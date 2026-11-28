import type { DateRange } from '@/types';
import { downloadCsv, EmptyExportError, exportFilename } from '@/utils/csv';
import type { AnalyticsReport } from '../types';

export type ReportId = 'revenue' | 'orders' | 'customers' | 'products' | 'categories' | 'stock';

export const REPORTS: { id: ReportId; label: string }[] = [
  { id: 'revenue', label: 'Revenue by period' },
  { id: 'orders', label: 'Orders by status & payment' },
  { id: 'customers', label: 'Customer growth' },
  { id: 'products', label: 'Product sales' },
  { id: 'categories', label: 'Category performance' },
  { id: 'stock', label: 'Stock performance' },
];

/** Builds and downloads one analytics report as CSV. Throws EmptyExportError when there is nothing to export. */
export function exportReport(id: ReportId, report: AnalyticsReport, range: DateRange) {
  const file = exportFilename(`${id}-report`, range.from, range.to);
  switch (id) {
    case 'revenue':
      if (report.series.every((p) => p.orders === 0)) throw new EmptyExportError();
      return downloadCsv(file, report.series, [
        { header: 'Period start', value: (p) => p.date.slice(0, 10) },
        { header: 'Period', value: (p) => p.label },
        { header: 'Revenue', value: (p) => p.revenue.toFixed(2) },
        { header: 'Orders', value: (p) => p.orders },
        { header: 'Unique customers', value: (p) => p.customers },
        { header: 'Previous period revenue', value: (p) => p.previousRevenue.toFixed(2) },
        { header: 'Previous period orders', value: (p) => p.previousOrders },
      ]);
    case 'orders': {
      const rows = [
        ...report.statusDistribution.map((d) => ({ group: 'Order status', ...d })),
        ...report.paymentDistribution.map((d) => ({ group: 'Payment status', ...d })),
      ];
      if (rows.every((r) => r.value === 0)) throw new EmptyExportError();
      return downloadCsv(file, rows, [
        { header: 'Group', value: (r) => r.group },
        { header: 'Status', value: (r) => r.name },
        { header: 'Orders', value: (r) => r.value },
        { header: 'Share %', value: (r) => r.percent.toFixed(2) },
      ]);
    }
    case 'customers':
      return downloadCsv(file, report.customers.growth, [
        { header: 'Period start', value: (p) => p.date.slice(0, 10) },
        { header: 'Period', value: (p) => p.label },
        { header: 'New customers', value: (p) => p.new },
        { header: 'Total customers', value: (p) => p.total },
      ]);
    case 'products':
      return downloadCsv(file, report.productSales, [
        { header: 'Product ID', value: (p) => p.productId },
        { header: 'Product', value: (p) => p.name },
        { header: 'Category', value: (p) => p.categoryName },
        { header: 'Units sold', value: (p) => p.unitsSold },
        { header: 'Revenue', value: (p) => p.revenue.toFixed(2) },
      ]);
    case 'categories':
      return downloadCsv(file, report.categories, [
        { header: 'Category', value: (c) => c.categoryName },
        { header: 'Units sold', value: (c) => c.unitsSold },
        { header: 'Revenue', value: (c) => c.revenue.toFixed(2) },
        { header: 'Revenue share %', value: (c) => c.share.toFixed(2) },
      ]);
    case 'stock':
      return downloadCsv(file, report.stock, [
        { header: 'Product ID', value: (s) => s.productId },
        { header: 'Product', value: (s) => s.name },
        { header: 'Category', value: (s) => s.categoryName },
        { header: 'Stock', value: (s) => s.stock },
        { header: 'Units sold (period)', value: (s) => s.unitsSold },
        { header: 'Days of cover', value: (s) => s.daysOfCover ?? '' },
        { header: 'Stock status', value: (s) => s.status },
      ]);
  }
}
