import type { Granularity } from '@/types';
import type { ComparisonPoint } from '@/features/analytics/types';
import { Card, SegmentedControl } from '@/components/ui/Card';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { EmptyState, Skeleton } from '@/components/feedback/States';
import { formatCurrency } from '@/utils/format';

export interface SalesOverviewCardProps {
  data?: ComparisonPoint[];
  loading?: boolean;
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  granularityOptions: { value: Granularity; label: string; disabled?: boolean }[];
  title?: string;
}

export function SalesOverviewCard({ data, loading, granularity, onGranularityChange, granularityOptions, title = 'Sales overview' }: SalesOverviewCardProps) {
  const total = data?.reduce((s, p) => s + p.revenue, 0) ?? 0;
  const prevTotal = data?.reduce((s, p) => s + p.previousRevenue, 0) ?? 0;
  return (
    <Card
      title={title}
      description={
        data ? (
          <>
            <span className="tabular font-medium text-fg">{formatCurrency(total)}</span> revenue · previous period{' '}
            <span className="tabular">{formatCurrency(prevTotal)}</span>
          </>
        ) : (
          'Revenue for the selected period'
        )
      }
      actions={<SegmentedControl label="Chart interval" value={granularity} onChange={onGranularityChange} options={granularityOptions} />}
    >
      {loading ? (
        <Skeleton className="h-[300px] w-full" />
      ) : !data?.length || (total === 0 && prevTotal === 0) ? (
        <EmptyState title="No revenue in this period" description="Paid orders will appear here." className="h-[300px]" />
      ) : (
        <RevenueChart data={data} />
      )}
    </Card>
  );
}
