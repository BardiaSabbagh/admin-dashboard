import { PageHeader } from '@/components/layout/PageHeader';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import { ErrorState } from '@/components/feedback/States';
import { useAuthStore } from '@/stores/authStore';
import { useRangeFilter } from '@/hooks/useRangeFilter';
import { useDashboardOverview } from '@/features/analytics/hooks/useAnalytics';
import { KpiGrid } from '@/features/dashboard/components/KpiGrid';
import { SalesOverviewCard } from '@/features/dashboard/components/SalesOverviewCard';
import { LowStockCard, OrderStatusCard, TopProductsCard } from '@/features/dashboard/components/DashboardWidgets';
import { RecentOrdersCard } from '@/features/dashboard/components/RecentOrdersCard';
import { formatRange } from '@/utils/dateRange';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const filter = useRangeFilter('30d');
  const { data, isLoading, isError, error, refetch } = useDashboardOverview(filter.range, filter.granularity);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Welcome back${user ? `, ${user.firstName}` : ''}. Showing ${formatRange(filter.range)}.`}
        actions={<DateRangePicker value={filter.value} onChange={filter.setRange} />}
      />
      {isError ? (
        <div className="card">
          <ErrorState title="Could not load dashboard" error={error} onRetry={() => refetch()} />
        </div>
      ) : (
        <div className="space-y-6">
          <KpiGrid kpis={data?.kpis} loading={isLoading} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SalesOverviewCard
                data={data?.series}
                loading={isLoading}
                granularity={filter.granularity}
                onGranularityChange={filter.setGranularity}
                granularityOptions={filter.granularityOptions}
              />
            </div>
            <OrderStatusCard data={data?.statusDistribution} loading={isLoading} />
          </div>
          <RecentOrdersCard />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <TopProductsCard data={data?.topProducts} loading={isLoading} />
            <LowStockCard data={data?.lowStock} loading={isLoading} />
          </div>
        </div>
      )}
    </>
  );
}
