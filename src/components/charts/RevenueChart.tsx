import { memo } from 'react';
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ComparisonPoint } from '@/features/analytics/types';
import { formatCurrency } from '@/utils/format';
import { axisProps, ChartTooltip, gridProps } from './ChartTooltip';

export interface RevenueChartProps {
  data: ComparisonPoint[];
  showComparison?: boolean;
  height?: number;
}

/** Revenue area chart with an optional dashed previous-period line. */
export const RevenueChart = memo(function RevenueChart({ data, showComparison = true, height = 300 }: RevenueChartProps) {
  return (
    <div style={{ height }} role="img" aria-label="Revenue over time chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity={0.22} />
              <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="label" {...axisProps} minTickGap={24} />
          <YAxis {...axisProps} width={64} tickFormatter={(v: number) => formatCurrency(v, { compact: true })} />
          <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} cursor={{ stroke: 'rgb(var(--border))' }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Current period"
            stroke="rgb(var(--primary))"
            strokeWidth={2}
            fill="url(#revenueFill)"
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
          {showComparison && (
            <Line
              type="monotone"
              dataKey="previousRevenue"
              name="Previous period"
              stroke="rgb(var(--fg-muted))"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
});
