import { Link } from 'react-router-dom';
import { Ban, DollarSign, Download, Receipt, RotateCcw, ShoppingCart, UserPlus, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, SegmentedControl } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import { KpiCard } from '@/components/charts/KpiCard';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { ORDER_STATUS_COLORS, PAYMENT_STATUS_COLORS, StockBadge } from '@/components/ui/StatusBadge';
import { EmptyState, ErrorState, Skeleton } from '@/components/feedback/States';
import { ProductImage } from '@/components/ui/ProductImage';
import { useRangeFilter } from '@/hooks/useRangeFilter';
import { useAnalyticsReport } from '@/features/analytics/hooks/useAnalytics';
import {
  CategoryChart,
  CustomerGrowthChart,
  OrdersOverTimeChart,
  RevenueByPeriodChart,
  SpendingTrendChart,
} from '@/features/analytics/components/AnalyticsCharts';
import { exportReport, REPORTS, type ReportId } from '@/features/analytics/services/reports';
import { percentChange } from '@/features/analytics/services/metrics';
import type { AnalyticsReport } from '@/features/analytics/types';
import { EmptyExportError } from '@/utils/csv';
import { formatRange } from '@/utils/dateRange';
import { formatCurrency, formatNumber, formatPercent } from '@/utils/format';
import { toast } from '@/stores/toastStore';
import type { DateRange } from '@/types';

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4" aria-labelledby={`section-${title}`}>
      <div>
        <h2 id={`section-${title}`} className="text-lg font-semibold text-fg">
          {title}
        </h2>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

function runExport(id: ReportId, report: AnalyticsReport | undefined, range: DateRange) {
  if (!report) return toast.error('Report not ready', 'Wait for the data to load and try again.');
  try {
    exportReport(id, report, range);
    toast.success('Report exported', REPORTS.find((r) => r.id === id)?.label);
  } catch (error) {
    if (error instanceof EmptyExportError) toast.warning('Nothing to export', error.message);
    else toast.error('Export failed', error instanceof Error ? error.message : undefined);
  }
}

function ExportButton({ id, report, range }: { id: ReportId; report?: AnalyticsReport; range: DateRange }) {
  return (
    <Button size="sm" variant="ghost" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={() => runExport(id, report, range)} disabled={!report}>
      CSV
    </Button>
  );
}

export default function AnalyticsPage() {
  const filter = useRangeFilter('12m');
  const { data, isLoading, isError, error, refetch } = useAnalyticsReport(filter.range, filter.granularity);
  const range = filter.range;
  const c = data?.customers;

  return (
    <>
      <PageHeader
        title="Analytics"
        description={`Reports for ${formatRange(range)}. All figures are calculated from order, customer and product data.`}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Analytics' }]}
        actions={
          <>
            <SegmentedControl label="Interval" size="md" value={filter.granularity} onChange={filter.setGranularity} options={filter.granularityOptions} />
            <DateRangePicker value={filter.value} onChange={filter.setRange} />
            <Dropdown
              label="Export reports"
              items={REPORTS.map((r) => ({ label: r.label, onSelect: () => runExport(r.id, data, range) }))}
              trigger={(props) => (
                <Button {...props} leftIcon={<Download className="h-4 w-4" />} disabled={!data}>
                  Export
                </Button>
              )}
            />
          </>
        }
      />

      {isError ? (
        <div className="card">
          <ErrorState title="Could not load analytics" error={error} onRetry={() => refetch()} />
        </div>
      ) : (
        <div className="space-y-10">
          <Section title="Revenue" description="Paid, non-cancelled orders only.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <KpiCard label="Total revenue" icon={<DollarSign />} loading={isLoading} value={formatCurrency(data?.kpis.revenue.current ?? 0)} change={data?.kpis.revenue.change ?? null} previous={data ? formatCurrency(data.kpis.revenue.previous, { compact: true }) : undefined} />
              <KpiCard label="Average order value" icon={<Receipt />} loading={isLoading} value={formatCurrency(data?.kpis.averageOrderValue.current ?? 0)} change={data?.kpis.averageOrderValue.change ?? null} previous={data ? formatCurrency(data.kpis.averageOrderValue.previous) : undefined} />
              <KpiCard label="Paying customers" icon={<Users />} loading={isLoading} value={formatNumber(data?.kpis.customers.current ?? 0)} change={data?.kpis.customers.change ?? null} previous={data ? formatNumber(data.kpis.customers.previous) : undefined} />
            </div>
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <Card title="Revenue trend" description="Current vs previous period" actions={<ExportButton id="revenue" report={data} range={range} />}>
                {isLoading ? <Skeleton className="h-[280px]" /> : data && <RevenueChart data={data.series} height={280} />}
              </Card>
              <Card title="Revenue by period" description={`Grouped ${filter.granularity === 'day' ? 'daily' : `${filter.granularity}ly`}`}>
                {isLoading ? <Skeleton className="h-[280px]" /> : data && <RevenueByPeriodChart data={data.series} />}
              </Card>
            </div>
          </Section>

          <Section title="Orders" description="Volume, fulfilment status and payment outcomes.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <KpiCard label="Total orders" icon={<ShoppingCart />} loading={isLoading} value={formatNumber(data?.kpis.orders.current ?? 0)} change={data?.kpis.orders.change ?? null} previous={data ? formatNumber(data.kpis.orders.previous) : undefined} />
              <KpiCard
                label="Cancellation rate"
                icon={<Ban />}
                invert
                loading={isLoading}
                value={formatPercent(data?.cancellationRate ?? 0)}
                change={data ? percentChange(data.cancellationRate, data.previousCancellationRate) : null}
                previous={data ? formatPercent(data.previousCancellationRate) : undefined}
              />
              <KpiCard
                label="Refunded / failed payments"
                icon={<RotateCcw />}
                invert
                loading={isLoading}
                value={formatNumber((data?.paymentDistribution.find((p) => p.name === 'Refunded')?.value ?? 0) + (data?.paymentDistribution.find((p) => p.name === 'Failed')?.value ?? 0))}
                change={null}
                hint="In selected period"
              />
            </div>
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <Card title="Orders over time" className="xl:col-span-3" actions={<ExportButton id="orders" report={data} range={range} />}>
                {isLoading ? <Skeleton className="h-[280px]" /> : data && <OrdersOverTimeChart data={data.series} />}
              </Card>
              <Card title="Orders by status" className="xl:col-span-1">
                {isLoading ? (
                  <Skeleton className="h-52" />
                ) : data && data.kpis.orders.current > 0 ? (
                  <DonutChart centerLabel="Orders" data={data.statusDistribution.map((d) => ({ ...d, color: ORDER_STATUS_COLORS[d.name] }))} />
                ) : (
                  <EmptyState title="No orders in this period" />
                )}
              </Card>
              <Card title="Payment status" className="xl:col-span-1">
                {isLoading ? (
                  <Skeleton className="h-52" />
                ) : data && data.kpis.orders.current > 0 ? (
                  <DonutChart centerLabel="Payments" data={data.paymentDistribution.map((d) => ({ ...d, color: PAYMENT_STATUS_COLORS[d.name] }))} />
                ) : (
                  <EmptyState title="No payments in this period" />
                )}
              </Card>
              <Card title="Fulfilment summary" className="xl:col-span-1">
                {isLoading || !data ? (
                  <Skeleton className="h-52" />
                ) : (
                  <ul className="space-y-3">
                    {data.statusDistribution.map((s) => (
                      <li key={s.name}>
                        <div className="mb-1 flex justify-between text-sm">
                          <Link to={`/orders?orderStatus=${s.name}`} className="text-fg hover:text-primary hover:underline">
                            {s.name}
                          </Link>
                          <span className="tabular text-fg-muted">
                            {formatNumber(s.value)} · {formatPercent(s.percent)}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                          <div className="h-full rounded-full" style={{ width: `${s.percent}%`, background: ORDER_STATUS_COLORS[s.name] }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </Section>

          <Section title="Customers" description="Acquisition, retention and spending behaviour.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard label="Total customers" icon={<Users />} loading={isLoading} value={formatNumber(c?.totalCustomers ?? 0)} change={null} hint="Registered by end of period" />
              <KpiCard label="New customers" icon={<UserPlus />} loading={isLoading} value={formatNumber(c?.newCustomers ?? 0)} change={c ? percentChange(c.newCustomers, c.newCustomersPrevious) : null} previous={c ? formatNumber(c.newCustomersPrevious) : undefined} />
              <KpiCard label="Returning customers" icon={<RotateCcw />} loading={isLoading} value={formatNumber(c?.returningCustomers ?? 0)} change={null} hint={c ? `of ${formatNumber(c.activeCustomers)} buyers in period` : undefined} />
              <KpiCard
                label="Repeat purchase rate"
                icon={<Receipt />}
                loading={isLoading}
                value={formatPercent(c && c.activeCustomers ? (c.returningCustomers / c.activeCustomers) * 100 : 0)}
                change={null}
                hint="Returning ÷ active buyers"
              />
            </div>
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <Card title="Customer growth" actions={<ExportButton id="customers" report={data} range={range} />}>
                {isLoading ? <Skeleton className="h-[280px]" /> : c && <CustomerGrowthChart data={c.growth} />}
              </Card>
              <Card title="Customer spending trend" description="Average revenue per buying customer">
                {isLoading ? <Skeleton className="h-[280px]" /> : c && <SpendingTrendChart data={c.spending} />}
              </Card>
            </div>
          </Section>

          <Section title="Products" description="Best sellers, category performance and inventory health.">
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <Card title="Top-selling products" description="By revenue" actions={<ExportButton id="products" report={data} range={range} />} bodyClassName="p-0 pt-4">
                {isLoading ? (
                  <Skeleton className="m-5 h-64" />
                ) : !data?.productSales.length ? (
                  <EmptyState title="No product sales in this period" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-sm">
                      <caption className="sr-only">Top-selling products</caption>
                      <thead>
                        <tr className="border-b border-border bg-surface-muted/50 text-left text-xs uppercase tracking-wide text-fg-muted">
                          <th scope="col" className="px-5 py-2.5 font-medium">Product</th>
                          <th scope="col" className="px-5 py-2.5 text-right font-medium">Units</th>
                          <th scope="col" className="px-5 py-2.5 text-right font-medium">Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.productSales.slice(0, 8).map((p) => (
                          <tr key={p.productId} className="border-b border-border last:border-0">
                            <td className="px-5 py-2.5">
                              <Link to={`/products/${p.productId}`} className="flex items-center gap-3 hover:text-primary">
                                <ProductImage src={p.image} alt={p.name} className="h-9 w-9" />
                                <span className="min-w-0">
                                  <span className="block truncate font-medium">{p.name}</span>
                                  <span className="block text-xs text-fg-muted">{p.categoryName}</span>
                                </span>
                              </Link>
                            </td>
                            <td className="tabular px-5 py-2.5 text-right">{formatNumber(p.unitsSold)}</td>
                            <td className="tabular px-5 py-2.5 text-right font-medium">{formatCurrency(p.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
              <Card title="Best-performing categories" description="Revenue by category" actions={<ExportButton id="categories" report={data} range={range} />}>
                {isLoading ? <Skeleton className="h-64" /> : data?.categories.length ? <CategoryChart data={data.categories} /> : <EmptyState title="No category sales in this period" />}
              </Card>
            </div>
            <Card title="Stock performance" description="Days of cover = current stock ÷ average daily units sold in the period" actions={<ExportButton id="stock" report={data} range={range} />} bodyClassName="p-0 pt-4">
              {isLoading ? (
                <Skeleton className="m-5 h-64" />
              ) : (
                <div className="max-h-[420px] overflow-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <caption className="sr-only">Stock performance</caption>
                    <thead className="sticky top-0 bg-surface">
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-fg-muted">
                        <th scope="col" className="px-5 py-2.5 font-medium">Product</th>
                        <th scope="col" className="px-5 py-2.5 text-right font-medium">Stock</th>
                        <th scope="col" className="px-5 py-2.5 text-right font-medium">Sold (period)</th>
                        <th scope="col" className="px-5 py-2.5 text-right font-medium">Days of cover</th>
                        <th scope="col" className="px-5 py-2.5 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data?.stock.map((s) => (
                        <tr key={s.productId} className="border-b border-border last:border-0">
                          <td className="px-5 py-2.5">
                            <Link to={`/products/${s.productId}`} className="font-medium hover:text-primary hover:underline">
                              {s.name}
                            </Link>
                            <span className="block text-xs text-fg-muted">{s.categoryName}</span>
                          </td>
                          <td className="tabular px-5 py-2.5 text-right">{s.stock}</td>
                          <td className="tabular px-5 py-2.5 text-right">{s.unitsSold}</td>
                          <td className="tabular px-5 py-2.5 text-right">{s.daysOfCover === null ? '—' : s.daysOfCover > 999 ? '999+' : s.daysOfCover}</td>
                          <td className="px-5 py-2.5">
                            <StockBadge status={s.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </Section>
        </div>
      )}
    </>
  );
}
