import { DollarSign, Receipt, ShoppingCart, Users } from 'lucide-react';
import { KpiCard } from '@/components/charts/KpiCard';
import type { Kpis } from '@/features/analytics/types';
import { formatCurrency, formatNumber } from '@/utils/format';

export function KpiGrid({ kpis, loading }: { kpis?: Kpis; loading?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Total Revenue"
        icon={<DollarSign />}
        loading={loading}
        value={formatCurrency(kpis?.revenue.current ?? 0)}
        change={kpis?.revenue.change ?? null}
        previous={kpis ? formatCurrency(kpis.revenue.previous, { compact: true }) : undefined}
      />
      <KpiCard
        label="Total Orders"
        icon={<ShoppingCart />}
        loading={loading}
        value={formatNumber(kpis?.orders.current ?? 0)}
        change={kpis?.orders.change ?? null}
        previous={kpis ? formatNumber(kpis.orders.previous) : undefined}
      />
      <KpiCard
        label="Total Customers"
        icon={<Users />}
        loading={loading}
        value={formatNumber(kpis?.customers.current ?? 0)}
        change={kpis?.customers.change ?? null}
        previous={kpis ? formatNumber(kpis.customers.previous) : undefined}
        hint="Unique buyers in period"
      />
      <KpiCard
        label="Average Order Value"
        icon={<Receipt />}
        loading={loading}
        value={formatCurrency(kpis?.averageOrderValue.current ?? 0)}
        change={kpis?.averageOrderValue.change ?? null}
        previous={kpis ? formatCurrency(kpis.averageOrderValue.previous) : undefined}
      />
    </div>
  );
}
