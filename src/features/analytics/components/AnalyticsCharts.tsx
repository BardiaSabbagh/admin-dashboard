import { memo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CategoryPerformance, ComparisonPoint, CustomerMetrics } from '../types';
import { axisProps, CHART_COLORS, ChartTooltip, gridProps } from '@/components/charts/ChartTooltip';
import { formatCurrency, formatNumber } from '@/utils/format';

const legend = { iconType: 'circle' as const, iconSize: 8, wrapperStyle: { fontSize: 12, paddingTop: 8 } };

export const OrdersOverTimeChart = memo(function OrdersOverTimeChart({ data }: { data: ComparisonPoint[] }) {
  return (
    <div className="h-[280px]" role="img" aria-label="Orders over time chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="label" {...axisProps} minTickGap={20} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip content={<ChartTooltip valueFormatter={(v) => formatNumber(v)} />} cursor={{ fill: 'rgb(var(--surface-muted))' }} />
          <Legend {...legend} />
          <Bar dataKey="orders" name="Current period" fill="rgb(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
          <Bar dataKey="previousOrders" name="Previous period" fill="rgb(var(--border))" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export const RevenueByPeriodChart = memo(function RevenueByPeriodChart({ data }: { data: ComparisonPoint[] }) {
  return (
    <div className="h-[280px]" role="img" aria-label="Revenue by period chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="label" {...axisProps} minTickGap={20} />
          <YAxis {...axisProps} width={64} tickFormatter={(v: number) => formatCurrency(v, { compact: true })} />
          <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} cursor={{ fill: 'rgb(var(--surface-muted))' }} />
          <Bar dataKey="revenue" name="Revenue" fill="rgb(var(--chart-2))" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export const CustomerGrowthChart = memo(function CustomerGrowthChart({ data }: { data: CustomerMetrics['growth'] }) {
  return (
    <div className="h-[280px]" role="img" aria-label="Customer growth chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="label" {...axisProps} minTickGap={20} />
          <YAxis yAxisId="left" {...axisProps} allowDecimals={false} />
          <YAxis yAxisId="right" orientation="right" {...axisProps} allowDecimals={false} />
          <Tooltip content={<ChartTooltip valueFormatter={(v) => formatNumber(v)} />} />
          <Legend {...legend} />
          <Bar yAxisId="right" dataKey="new" name="New customers" fill="rgb(var(--chart-4))" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          <Line yAxisId="left" type="monotone" dataKey="total" name="Total customers" stroke="rgb(var(--primary))" strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
});

export const SpendingTrendChart = memo(function SpendingTrendChart({ data }: { data: CustomerMetrics['spending'] }) {
  return (
    <div className="h-[280px]" role="img" aria-label="Average spend per customer chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="label" {...axisProps} minTickGap={20} />
          <YAxis {...axisProps} width={64} tickFormatter={(v: number) => formatCurrency(v, { compact: true })} />
          <Tooltip content={<ChartTooltip valueFormatter={(v, name) => (name === 'Buyers' ? formatNumber(v) : formatCurrency(v))} />} />
          <Legend {...legend} />
          <Line type="monotone" dataKey="averageSpend" name="Avg. spend per buyer" stroke="rgb(var(--chart-3))" strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

export const CategoryChart = memo(function CategoryChart({ data }: { data: CategoryPerformance[] }) {
  return (
    <div style={{ height: Math.max(220, data.length * 40) }} role="img" aria-label="Revenue by category chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid {...gridProps} horizontal={false} vertical />
          <XAxis type="number" {...axisProps} tickFormatter={(v: number) => formatCurrency(v, { compact: true })} />
          <YAxis type="category" dataKey="categoryName" {...axisProps} width={140} />
          <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} cursor={{ fill: 'rgb(var(--surface-muted))' }} />
          <Bar dataKey="revenue" name="Revenue" radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false} fill={CHART_COLORS[0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});
