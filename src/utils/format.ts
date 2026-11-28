export interface FormatConfig {
  currency: string;
  timeZone: string;
  locale: string;
}

const config: FormatConfig = {
  currency: 'USD',
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  locale: 'en-US',
};

const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

function getFormatter<T extends Intl.NumberFormat | Intl.DateTimeFormat>(key: string, create: () => T): T {
  const existing = cache.get(key) as T | undefined;
  if (existing) return existing;
  const created = create();
  cache.set(key, created);
  return created;
}

/** Updates the global formatting configuration (driven by the Settings page). */
export function setFormatConfig(next: Partial<FormatConfig>) {
  Object.assign(config, next);
  cache.clear();
}

export function getFormatConfig(): Readonly<FormatConfig> {
  return config;
}

export function formatCurrency(value: number, options: { compact?: boolean } = {}) {
  const key = `cur-${config.currency}-${options.compact ? 'c' : 'f'}`;
  return getFormatter(
    key,
    () =>
      new Intl.NumberFormat(config.locale, {
        style: 'currency',
        currency: config.currency,
        notation: options.compact ? 'compact' : 'standard',
        maximumFractionDigits: options.compact ? 1 : 2,
        minimumFractionDigits: options.compact ? 0 : 2,
      }),
  ).format(value);
}

export function formatNumber(value: number, options: { compact?: boolean } = {}) {
  return getFormatter(
    `num-${options.compact ? 'c' : 'f'}`,
    () => new Intl.NumberFormat(config.locale, { notation: options.compact ? 'compact' : 'standard', maximumFractionDigits: 1 }),
  ).format(value);
}

export function formatPercent(value: number, digits = 1) {
  return `${value.toFixed(digits)}%`;
}

/** Signed percentage change (e.g. "+12.4%"). Returns null when there is no baseline. */
export function formatChange(change: number | null) {
  if (change === null || !Number.isFinite(change)) return null;
  const sign = change > 0 ? '+' : '';
  return `${sign}${change.toFixed(1)}%`;
}

function toDate(value: string | Date) {
  return typeof value === 'string' ? new Date(value) : value;
}

export function formatDate(value: string | Date) {
  return getFormatter(
    `date-${config.timeZone}`,
    () => new Intl.DateTimeFormat(config.locale, { dateStyle: 'medium', timeZone: config.timeZone }),
  ).format(toDate(value));
}

export function formatDateTime(value: string | Date) {
  return getFormatter(
    `datetime-${config.timeZone}`,
    () =>
      new Intl.DateTimeFormat(config.locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: config.timeZone,
      }),
  ).format(toDate(value));
}

export function formatRelative(value: string | Date, now: Date = new Date()) {
  const diffMs = now.getTime() - toDate(value).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function fullName(user: { firstName: string; lastName: string }) {
  return `${user.firstName} ${user.lastName}`.trim();
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}
