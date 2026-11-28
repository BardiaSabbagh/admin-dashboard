import type { ReactNode } from 'react';

export interface InfoItem {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}

/** Definition list for detail pages. */
export function InfoList({ items }: { items: InfoItem[] }) {
  return (
    <dl className="space-y-3.5">
      {items.map((item) => (
        <div key={item.label} className="flex items-start gap-3">
          {item.icon && <span className="mt-0.5 text-fg-muted [&>svg]:h-4 [&>svg]:w-4">{item.icon}</span>}
          <div className="min-w-0 flex-1">
            <dt className="text-xs text-fg-muted">{item.label}</dt>
            <dd className="mt-0.5 break-words text-sm text-fg">{item.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface-muted/40 p-4">
      <p className="text-xs text-fg-muted">{label}</p>
      <p className="tabular mt-1 text-xl font-semibold text-fg">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-fg-muted">{sub}</p>}
    </div>
  );
}
