import type { Paginated, SortDirection } from '@/types';

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export function normalize(value: string) {
  return value.toLowerCase().trim();
}

/** Case-insensitive match of a search term against any of the given string fields. */
export function matchesSearch(term: string | undefined, fields: (string | number | undefined)[]) {
  if (!term) return true;
  const q = normalize(term);
  if (!q) return true;
  const digits = q.replace(/\D/g, '');
  return fields.some((field) => {
    if (field === undefined) return false;
    const text = normalize(String(field));
    if (text.includes(q)) return true;
    // Allow phone-number searches regardless of formatting.
    return digits.length >= 3 && /^[\d\s()+-]+$/.test(q) && text.replace(/\D/g, '').includes(digits);
  });
}

type SortValue = string | number | Date | null | undefined;

export function compareValues(a: SortValue, b: SortValue): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

export function sortBy<T>(items: T[], getValue: (item: T) => SortValue, dir: SortDirection = 'asc'): T[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => compareValues(getValue(a), getValue(b)) * factor);
}

export function paginate<T>(items: T[], page = 1, pageSize = DEFAULT_PAGE_SIZE): Paginated<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    data: items.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

/** Returns the list of page numbers to render, with `'…'` gaps. */
export function getPageWindow(current: number, total: number, siblings = 1): (number | '…')[] {
  const pages: (number | '…')[] = [];
  const start = Math.max(2, current - siblings);
  const end = Math.min(total - 1, current + siblings);
  pages.push(1);
  if (start > 2) pages.push('…');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('…');
  if (total > 1) pages.push(total);
  return pages;
}
