import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { SortDirection } from '@/types';
import { Skeleton } from '@/components/feedback/States';
import { cn } from '@/utils/cn';

export interface Column<T, K extends string = string> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Sort key sent to the API; omit for non-sortable columns. */
  sortKey?: K;
  className?: string;
  headerClassName?: string;
  align?: 'left' | 'right' | 'center';
}

export interface SortState<K extends string> {
  sortBy?: K;
  sortDir?: SortDirection;
}

export interface DataTableProps<T, K extends string> {
  columns: Column<T, K>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  /** True while refetching with placeholder data (dims the table). */
  fetching?: boolean;
  sort?: SortState<K>;
  onSortChange?: (sort: SortState<K>) => void;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  caption: string;
  skeletonRows?: number;
}

/** Generic, accessible data table with server-driven sorting. Scrolls horizontally inside its card. */
export function DataTable<T, K extends string>({
  columns,
  rows,
  rowKey,
  loading,
  fetching,
  sort,
  onSortChange,
  onRowClick,
  empty,
  caption,
  skeletonRows = 8,
}: DataTableProps<T, K>) {
  const toggleSort = (key: K) => {
    if (!onSortChange) return;
    if (sort?.sortBy !== key) onSortChange({ sortBy: key, sortDir: 'asc' });
    else if (sort.sortDir === 'asc') onSortChange({ sortBy: key, sortDir: 'desc' });
    else onSortChange({ sortBy: undefined, sortDir: undefined });
  };

  const alignClass = (align?: Column<T, K>['align']) => (align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left');

  return (
    <div className="scrollbar-thin relative w-full overflow-x-auto">
      <table className={cn('w-full min-w-[720px] border-collapse text-sm transition-opacity', fetching && !loading && 'opacity-60')}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border bg-surface-muted/50">
            {columns.map((col) => {
              const active = col.sortKey && sort?.sortBy === col.sortKey;
              const ariaSort = active ? (sort?.sortDir === 'asc' ? 'ascending' : 'descending') : col.sortKey ? 'none' : undefined;
              return (
                <th
                  key={col.id}
                  scope="col"
                  aria-sort={ariaSort}
                  className={cn('whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-fg-muted', alignClass(col.align), col.headerClassName)}
                >
                  {col.sortKey ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.sortKey as K)}
                      className={cn('inline-flex items-center gap-1 rounded uppercase hover:text-fg', active && 'text-fg')}
                    >
                      {col.header}
                      {active ? (
                        sort?.sortDir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" aria-hidden /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-40" aria-hidden />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: skeletonRows }).map((_, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  {columns.map((col) => (
                    <td key={col.id} className="px-4 py-3.5">
                      <Skeleton className="h-4 w-full max-w-[140px]" />
                    </td>
                  ))}
                </tr>
              ))
            : rows?.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn('border-b border-border transition-colors last:border-0', onRowClick && 'cursor-pointer hover:bg-surface-muted/60')}
                >
                  {columns.map((col) => (
                    <td key={col.id} className={cn('px-4 py-3 align-middle text-fg', alignClass(col.align), col.className)}>
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && rows && rows.length === 0 && empty}
    </div>
  );
}
