import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { DateRange, Granularity } from '@/types';
import { queryKeys } from '@/services/api/queryKeys';
import { analyticsService } from '../services/analyticsService';
import type { RangeParams } from '../types';

export function toRangeParams(range: DateRange, granularity: Granularity): RangeParams {
  return { from: range.from.toISOString(), to: range.to.toISOString(), granularity };
}

export function useDashboardOverview(range: DateRange, granularity: Granularity) {
  const params = toRangeParams(range, granularity);
  return useQuery({
    queryKey: queryKeys.analytics.dashboard(params),
    queryFn: () => analyticsService.dashboard(params),
    placeholderData: keepPreviousData,
  });
}

export function useAnalyticsReport(range: DateRange, granularity: Granularity) {
  const params = toRangeParams(range, granularity);
  return useQuery({
    queryKey: queryKeys.analytics.report(params),
    queryFn: () => analyticsService.report(params),
    placeholderData: keepPreviousData,
  });
}
