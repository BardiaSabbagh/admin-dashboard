import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Skeleton } from '@/components/feedback/States';
import { formatChange } from '@/utils/format';
import { cn } from '@/utils/cn';

export interface KpiCardProps {
  label: string;
  value: string;
  change: number | null;
  previous?: string;
  icon: ReactNode;
  hint?: string;
  /** For metrics where a decrease is good (e.g. cancellation rate). */
  invert?: boolean;
  loading?: boolean;
}

export function KpiCard({ label, value, change, previous, icon, hint, invert, loading }: KpiCardProps) {
  const formatted = formatChange(change);
  const up = (change ?? 0) > 0;
  const flat = change === null || Math.abs(change) < 0.05;
  const positive = invert ? !up : up;
  const Trend = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-fg-muted">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft/60 text-primary-fg [&>svg]:h-[18px] [&>svg]:w-[18px]" aria-hidden>
          {icon}
        </span>
      </div>
      {loading ? (
        <div className="mt-2 space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-40" />
        </div>
      ) : (
        <>
          <p className="tabular mt-1 text-2xl font-semibold tracking-tight text-fg">{value}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {(change !== null || previous) && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium',
                  flat ? 'bg-surface-muted text-fg-muted' : positive ? 'bg-success-soft/70 text-success-fg' : 'bg-danger-soft/70 text-danger-fg',
                )}
              >
                <Trend className="h-3.5 w-3.5" aria-hidden />
                {formatted ?? 'n/a'}
                <span className="sr-only">{flat ? 'no change' : up ? 'increase' : 'decrease'}</span>
              </span>
            )}
            <span className="text-fg-muted">{previous ? `vs ${previous} previous period` : hint}</span>
          </div>
        </>
      )}
    </div>
  );
}
