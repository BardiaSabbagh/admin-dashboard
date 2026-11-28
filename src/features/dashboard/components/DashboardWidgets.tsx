import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, PackageCheck } from 'lucide-react';
import type { OrderStatus, Product } from '@/types';
import type { DistributionEntry, ProductSales } from '@/features/analytics/types';
import { Card } from '@/components/ui/Card';
import { DonutChart } from '@/components/charts/DonutChart';
import { ORDER_STATUS_COLORS, StockBadge } from '@/components/ui/StatusBadge';
import { ProductImage } from '@/components/ui/ProductImage';
import { EmptyState, Skeleton } from '@/components/feedback/States';
import { stockStatus } from '@/features/analytics/services/metrics';
import { formatCurrency, formatNumber } from '@/utils/format';

export function OrderStatusCard({ data, loading }: { data?: DistributionEntry<OrderStatus>[]; loading?: boolean }) {
  const navigate = useNavigate();
  const total = data?.reduce((s, d) => s + d.value, 0) ?? 0;
  return (
    <Card title="Order status" description="Distribution for the selected period">
      {loading ? (
        <Skeleton className="mx-auto h-48 w-48 rounded-full" />
      ) : total === 0 || !data ? (
        <EmptyState title="No orders in this period" description="Try a wider date range." />
      ) : (
        <DonutChart
          centerLabel="Orders"
          data={data.map((d) => ({ ...d, color: ORDER_STATUS_COLORS[d.name] }))}
          onSelect={(status) => navigate(`/orders?orderStatus=${status}`)}
        />
      )}
    </Card>
  );
}

export function TopProductsCard({ data, loading }: { data?: ProductSales[]; loading?: boolean }) {
  return (
    <Card title="Top selling products" description="By units sold (paid orders)" bodyClassName="px-2 pb-3 pt-3">
      {loading ? (
        <div className="space-y-3 px-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState title="No sales yet" description="No paid orders in this period." />
      ) : (
        <ul>
          {data.map((p, i) => (
            <li key={p.productId}>
              <Link to={`/products/${p.productId}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-muted/70">
                <span className="tabular w-4 text-xs font-medium text-fg-muted">{i + 1}</span>
                <ProductImage src={p.image} alt={p.name} className="h-10 w-10" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-fg">{p.name}</span>
                  <span className="block truncate text-xs text-fg-muted">{p.categoryName}</span>
                </span>
                <span className="text-right">
                  <span className="tabular block text-sm font-medium text-fg">{formatCurrency(p.revenue, { compact: true })}</span>
                  <span className="tabular block text-xs text-fg-muted">{formatNumber(p.unitsSold)} sold</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function LowStockCard({ data, loading }: { data?: Product[]; loading?: boolean }) {
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          Low stock alerts
          {!!data?.length && (
            <span className="rounded-full bg-warning-soft/70 px-2 py-0.5 text-xs font-medium text-warning-fg">{data.length}</span>
          )}
        </span>
      }
      description="Products at or below their threshold"
      actions={
        <Link to="/products?stockStatus=Low%20stock" className="text-sm font-medium text-primary hover:underline">
          View all
        </Link>
      }
      bodyClassName="px-2 pb-3 pt-3"
    >
      {loading ? (
        <div className="space-y-3 px-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState icon={<PackageCheck className="h-5 w-5" />} title="Inventory looks healthy" description="No products are below their stock threshold." />
      ) : (
        <ul>
          {data.map((p) => (
            <li key={p.id}>
              <Link to={`/products/${p.id}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-muted/70">
                <AlertTriangle className={p.stock === 0 ? 'h-4 w-4 shrink-0 text-danger' : 'h-4 w-4 shrink-0 text-warning'} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-fg">{p.name}</span>
                  <span className="tabular block text-xs text-fg-muted">
                    {p.stock} in stock · threshold {p.lowStockThreshold}
                  </span>
                </span>
                <StockBadge status={stockStatus(p)} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
