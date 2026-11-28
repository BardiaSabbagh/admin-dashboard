import type { TooltipProps } from 'recharts';

export interface ChartTooltipProps extends TooltipProps<number, string> {
  valueFormatter?: (value: number, name: string) => string;
  labelFormatter?: (label: string) => string;
}

/** Themed tooltip used by every Recharts chart. */
export function ChartTooltip({ active, payload, label, valueFormatter, labelFormatter }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[160px] rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-pop">
      {label !== undefined && <p className="mb-1.5 font-medium text-fg">{labelFormatter ? labelFormatter(String(label)) : label}</p>}
      <ul className="space-y-1">
        {payload.map((entry) => (
          <li key={String(entry.dataKey ?? entry.name)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-fg-muted">
              <span className="h-2 w-2 rounded-full" style={{ background: entry.color ?? (entry.payload as { fill?: string })?.fill }} aria-hidden />
              {entry.name}
            </span>
            <span className="tabular font-medium text-fg">
              {valueFormatter ? valueFormatter(Number(entry.value), String(entry.name)) : entry.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const axisProps = {
  stroke: 'rgb(var(--fg-muted))',
  tick: { fill: 'rgb(var(--fg-muted))', fontSize: 12 },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = {
  stroke: 'rgb(var(--chart-grid))',
  strokeDasharray: '3 3',
  vertical: false,
} as const;

export const CHART_COLORS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `rgb(var(--chart-${n}))`);
