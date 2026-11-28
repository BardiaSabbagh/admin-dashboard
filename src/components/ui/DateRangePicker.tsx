import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import type { DateRange } from '@/types';
import { DATE_PRESETS, formatRange, fromInputDate, rangeFromPreset, toInputDate, type DatePresetId } from '@/utils/dateRange';
import { Dropdown } from './Dropdown';
import { Button } from './Button';
import { cn } from '@/utils/cn';

export interface DateRangeValue {
  preset: DatePresetId;
  range: DateRange;
}

export interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  className?: string;
}

export function presetValue(preset: Exclude<DatePresetId, 'custom'>): DateRangeValue {
  return { preset, range: rangeFromPreset(preset) };
}

/** Preset shortcuts plus a custom from/to range. */
export function DateRangePicker({ value, onChange, className }: DateRangePickerProps) {
  const [from, setFrom] = useState(toInputDate(value.range.from));
  const [to, setTo] = useState(toInputDate(value.range.to));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFrom(toInputDate(value.range.from));
    setTo(toInputDate(value.range.to));
  }, [value.range.from, value.range.to]);

  const label = value.preset === 'custom' ? formatRange(value.range) : DATE_PRESETS.find((p) => p.id === value.preset)?.label;

  return (
    <div className={className}>
      <Dropdown
        label="Select date range"
        className="w-72 p-3"
        trigger={(props) => (
          <Button {...props} variant="outline" leftIcon={<CalendarDays className="h-4 w-4" />} className="w-full justify-start sm:w-auto">
            <span className="truncate">{label}</span>
          </Button>
        )}
      >
        {(close) => (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1">
              {DATE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChange(presetValue(p.id));
                    close();
                  }}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors',
                    value.preset === p.id ? 'bg-primary-soft/70 font-medium text-primary-fg' : 'text-fg hover:bg-surface-muted',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <form
              className="space-y-2 border-t border-border pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = fromInputDate(from);
                const t = fromInputDate(to, true);
                if (!f || !t) return setError('Enter both dates.');
                if (f > t) return setError('Start date must be before end date.');
                setError(null);
                onChange({ preset: 'custom', range: { from: f, to: t } });
                close();
              }}
            >
              <p className="text-label">Custom range</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-fg-muted">
                  From
                  <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-border bg-surface px-2 text-sm text-fg" />
                </label>
                <label className="text-xs text-fg-muted">
                  To
                  <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="mt-1 h-8 w-full rounded-lg border border-border bg-surface px-2 text-sm text-fg" />
                </label>
              </div>
              {error && (
                <p className="text-xs text-danger" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" size="sm" className="w-full">
                Apply
              </Button>
            </form>
          </div>
        )}
      </Dropdown>
    </div>
  );
}
