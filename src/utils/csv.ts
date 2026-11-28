export type CsvValue = string | number | boolean | null | undefined | Date;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvValue;
}

function escapeCell(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  const text = value instanceof Date ? value.toISOString() : String(value);
  // Neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const header = columns.map((c) => escapeCell(c.header)).join(',');
  const body = rows.map((row) => columns.map((c) => escapeCell(c.value(row))).join(','));
  return [header, ...body].join('\r\n');
}

export class EmptyExportError extends Error {
  constructor() {
    super('There is no data to export for the selected filters.');
    this.name = 'EmptyExportError';
  }
}

/** Builds a CSV file and triggers a browser download. Throws on empty input. */
export function downloadCsv<T>(filename: string, rows: T[], columns: CsvColumn<T>[]) {
  if (rows.length === 0) throw new EmptyExportError();
  const csv = toCsv(rows, columns);
  // BOM so Excel detects UTF-8.
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function exportFilename(report: string, from?: Date, to?: Date) {
  const d = (date: Date) => date.toISOString().slice(0, 10);
  const range = from && to ? `_${d(from)}_to_${d(to)}` : `_${d(new Date())}`;
  return `commerce-${report}${range}.csv`;
}
