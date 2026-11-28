import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  endOfDay,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
} from 'date-fns';
import type { DateRange, Granularity } from '@/types';

export const DATE_PRESETS = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: '12m', label: 'Last 12 months' },
  { id: 'ytd', label: 'Year to date' },
] as const;

export type DatePresetId = (typeof DATE_PRESETS)[number]['id'] | 'custom';

export function rangeFromPreset(preset: Exclude<DatePresetId, 'custom'>, now: Date = new Date()): DateRange {
  const to = endOfDay(now);
  switch (preset) {
    case '7d':
      return { from: startOfDay(subDays(now, 6)), to };
    case '30d':
      return { from: startOfDay(subDays(now, 29)), to };
    case '90d':
      return { from: startOfDay(subDays(now, 89)), to };
    case '12m':
      return { from: startOfMonth(subMonths(now, 11)), to };
    case 'ytd':
      return { from: startOfYear(now), to };
  }
}

/** The period of identical length immediately preceding `range`. */
export function previousRange(range: DateRange): DateRange {
  const days = differenceInCalendarDays(range.to, range.from) + 1;
  return {
    from: startOfDay(subDays(range.from, days)),
    to: endOfDay(subDays(range.from, 1)),
  };
}

export function isWithin(date: Date | string, range: DateRange) {
  const t = (typeof date === 'string' ? new Date(date) : date).getTime();
  return t >= range.from.getTime() && t <= range.to.getTime();
}

/** Picks a sensible default bucket size for a range. */
export function suggestGranularity(range: DateRange): Granularity {
  const days = differenceInCalendarDays(range.to, range.from) + 1;
  if (days <= 31) return 'day';
  if (days <= 120) return 'week';
  if (days <= 800) return 'month';
  return 'year';
}

export function bucketStart(date: Date, granularity: Granularity): Date {
  switch (granularity) {
    case 'day':
      return startOfDay(date);
    case 'week':
      return startOfWeek(date, { weekStartsOn: 1 });
    case 'month':
      return startOfMonth(date);
    case 'year':
      return startOfYear(date);
  }
}

function step(date: Date, granularity: Granularity): Date {
  switch (granularity) {
    case 'day':
      return addDays(date, 1);
    case 'week':
      return addWeeks(date, 1);
    case 'month':
      return addMonths(date, 1);
    case 'year':
      return addYears(date, 1);
  }
}

export function bucketLabel(date: Date, granularity: Granularity): string {
  switch (granularity) {
    case 'day':
      return format(date, 'MMM d');
    case 'week':
      return `Wk ${format(date, 'MMM d')}`;
    case 'month':
      return format(date, 'MMM yyyy');
    case 'year':
      return format(date, 'yyyy');
  }
}

/** Ordered list of bucket start dates covering `range`. */
export function enumerateBuckets(range: DateRange, granularity: Granularity): Date[] {
  const buckets: Date[] = [];
  let cursor = bucketStart(range.from, granularity);
  let guard = 0;
  while (cursor.getTime() <= range.to.getTime() && guard < 2000) {
    buckets.push(cursor);
    cursor = step(cursor, granularity);
    guard++;
  }
  return buckets;
}

export function formatRange(range: DateRange) {
  return `${format(range.from, 'MMM d, yyyy')} – ${format(range.to, 'MMM d, yyyy')}`;
}

export function toInputDate(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

export function fromInputDate(value: string, end = false): Date | null {
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return end ? endOfDay(date) : startOfDay(date);
}
