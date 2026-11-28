import { memo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatNumber, formatPercent } from '@/utils/format';
import { cn } from '@/utils/cn';
import { ChartTooltip } from './ChartTooltip';

export interface DonutDatum {
  name: string;
  value: number;
  percent: number;
  color: string;
}

export interface DonutChartProps {
  data: DonutDatum[];
  centerLabel: string;
  height?: number;
  onSelect?: (name: string) => void;
}

/** Interactive donut with a legend showing counts and percentages. */
export const DonutChart = memo(function DonutChart({ data, centerLabel, height = 220, onSelect }: DonutChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  const active = activeIndex !== null ? data[activeIndex] : undefined;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col">
      <div className="relative w-full max-w-[220px] shrink-0" style={{ height }} role="img" aria-label={`${centerLabel} donut chart`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="92%"
              paddingAngle={data.filter((d) => d.value > 0).length > 1 ? 2 : 0}
              stroke="none"
              isAnimationActive={false}
              onMouseEnter={(_, i) => setActiveIndex(i)}
              onMouseLeave={() => setActiveIndex(null)}
              onClick={(d: { name?: string }) => d.name && onSelect?.(d.name)}
              className={onSelect ? 'cursor-pointer' : undefined}
            >
              {data.map((d, i) => (
                <Cell key={d.name} fill={d.color} opacity={activeIndex === null || activeIndex === i ? 1 : 0.45} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip valueFormatter={(v) => formatNumber(v)} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular text-2xl font-semibold text-fg">{formatNumber(active?.value ?? total)}</span>
          <span className="text-xs text-fg-muted">{active?.name ?? centerLabel}</span>
        </div>
      </div>
      <ul className="w-full space-y-1.5">
        {data.map((d, i) => (
          <li key={d.name}>
            <button
              type="button"
              onMouseEnter={() => setActiveIndex(i)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(i)}
              onBlur={() => setActiveIndex(null)}
              onClick={() => onSelect?.(d.name)}
              disabled={!onSelect}
              className={cn(
                'flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors disabled:cursor-default',
                activeIndex === i && 'bg-surface-muted',
              )}
            >
              <span className="flex items-center gap-2 text-fg">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} aria-hidden />
                {d.name}
              </span>
              <span className="tabular text-fg-muted">
                <span className="font-medium text-fg">{formatNumber(d.value)}</span> · {formatPercent(d.percent)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
});
