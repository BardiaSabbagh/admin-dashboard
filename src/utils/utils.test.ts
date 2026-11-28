import { describe, expect, it } from 'vitest';
import { getPageWindow, matchesSearch, paginate, sortBy } from './query';
import { EmptyExportError, toCsv, downloadCsv } from './csv';
import { enumerateBuckets, previousRange, rangeFromPreset, suggestGranularity } from './dateRange';
import { formatChange, initials } from './format';

describe('query utilities', () => {
  it('matches search terms case-insensitively across fields', () => {
    expect(matchesSearch('ALEX', ['Alex Morgan', 'x@y.com'])).toBe(true);
    expect(matchesSearch('zzz', ['Alex Morgan'])).toBe(false);
    expect(matchesSearch('', ['anything'])).toBe(true);
  });

  it('matches phone numbers regardless of formatting', () => {
    expect(matchesSearch('555 123', ['+1 (555) 123-4567'])).toBe(true);
    expect(matchesSearch('5551234567', ['+1 (555) 123-4567'])).toBe(true);
  });

  it('sorts strings, numbers and handles direction', () => {
    const rows = [{ v: 'b', n: 2 }, { v: 'a', n: 10 }, { v: 'c', n: 1 }];
    expect(sortBy(rows, (r) => r.v).map((r) => r.v)).toEqual(['a', 'b', 'c']);
    expect(sortBy(rows, (r) => r.n, 'desc').map((r) => r.n)).toEqual([10, 2, 1]);
  });

  it('paginates and clamps out-of-range pages', () => {
    const items = Array.from({ length: 23 }, (_, i) => i);
    const p = paginate(items, 3, 10);
    expect(p.data).toEqual([20, 21, 22]);
    expect(p.totalPages).toBe(3);
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate([], 1, 10)).toMatchObject({ total: 0, totalPages: 1, data: [] });
  });

  it('builds a page window with gaps', () => {
    expect(getPageWindow(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10]);
    expect(getPageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(getPageWindow(1, 1)).toEqual([1]);
  });
});

describe('csv', () => {
  it('escapes quotes, commas and newlines', () => {
    const csv = toCsv([{ a: 'He said "hi"', b: 'x,y', c: 'line\nbreak' }], [
      { header: 'A', value: (r) => r.a },
      { header: 'B', value: (r) => r.b },
      { header: 'C', value: (r) => r.c },
    ]);
    expect(csv).toBe('A,B,C\r\n"He said ""hi""","x,y","line\nbreak"');
  });

  it('neutralises spreadsheet formulas but keeps negative numbers', () => {
    const csv = toCsv([{ v: '=SUM(A1)' }, { v: '-12.5' }], [{ header: 'V', value: (r) => r.v }]);
    expect(csv.split('\r\n')).toEqual(['V', "'=SUM(A1)", '-12.5']);
  });

  it('refuses to export an empty dataset', () => {
    expect(() => downloadCsv('x', [], [{ header: 'A', value: () => 1 }])).toThrow(EmptyExportError);
  });
});

describe('date ranges', () => {
  const now = new Date(2026, 5, 15, 12);

  it('computes presets and the previous period of equal length', () => {
    const range = rangeFromPreset('7d', now);
    expect(range.from.getDate()).toBe(9);
    const prev = previousRange(range);
    expect(prev.to.getTime()).toBeLessThan(range.from.getTime());
    expect(prev.from.getDate()).toBe(2);
  });

  it('enumerates buckets for each granularity', () => {
    const range = rangeFromPreset('12m', now);
    expect(enumerateBuckets(range, 'month')).toHaveLength(12);
    expect(enumerateBuckets(rangeFromPreset('7d', now), 'day')).toHaveLength(7);
    expect(suggestGranularity(rangeFromPreset('30d', now))).toBe('day');
    expect(suggestGranularity(rangeFromPreset('12m', now))).toBe('month');
  });
});

describe('formatting', () => {
  it('formats signed percentage change', () => {
    expect(formatChange(12.345)).toBe('+12.3%');
    expect(formatChange(-4)).toBe('-4.0%');
    expect(formatChange(null)).toBeNull();
  });

  it('creates initials', () => {
    expect(initials('Alex Morgan')).toBe('AM');
    expect(initials('  cher ')).toBe('C');
  });
});
