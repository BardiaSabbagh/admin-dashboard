import { useMemo } from 'react';
import { differenceInCalendarDays } from 'date-fns';
import type { DateRange, Granularity } from '@/types';
import { DATE_PRESETS, fromInputDate, rangeFromPreset, suggestGranularity, toInputDate, type DatePresetId } from '@/utils/dateRange';
import type { DateRangeValue } from '@/components/ui/DateRangePicker';
import { useUrlState } from './useUrlState';

export const GRANULARITY_OPTIONS: { value: Granularity; label: string }[] = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly' },
];

const PRESET_IDS = DATE_PRESETS.map((p) => p.id) as string[];

/** Date range + granularity filter stored in the URL (`?range=30d&g=day` or `?from=…&to=…`). */
export function useRangeFilter(defaultPreset: Exclude<DatePresetId, 'custom'> = '30d') {
  const [state, setState] = useUrlState({ range: defaultPreset as string, from: '', to: '', g: '' });

  const value = useMemo<DateRangeValue>(() => {
    if (state.range === 'custom' && state.from && state.to) {
      const from = fromInputDate(state.from);
      const to = fromInputDate(state.to, true);
      if (from && to && from <= to) return { preset: 'custom', range: { from, to } };
    }
    const preset = (PRESET_IDS.includes(state.range) ? state.range : defaultPreset) as Exclude<DatePresetId, 'custom'>;
    return { preset, range: rangeFromPreset(preset) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.range, state.from, state.to]);

  const days = differenceInCalendarDays(value.range.to, value.range.from) + 1;
  const isGranularityAllowed = (g: Granularity) => !(g === 'day' && days > 400) && !(g === 'week' && days > 1100);
  const requested = state.g as Granularity | '';
  const granularity: Granularity = requested && isGranularityAllowed(requested) ? requested : suggestGranularity(value.range);

  const setRange = (next: DateRangeValue) => {
    if (next.preset === 'custom') {
      setState({ range: 'custom', from: toInputDate(next.range.from), to: toInputDate(next.range.to), g: '' });
    } else {
      setState({ range: next.preset, from: '', to: '', g: '' });
    }
  };

  const setGranularity = (g: Granularity) => setState({ g });

  const options = GRANULARITY_OPTIONS.map((o) => ({ ...o, disabled: !isGranularityAllowed(o.value) }));

  return { value, range: value.range as DateRange, granularity, setRange, setGranularity, granularityOptions: options };
}
