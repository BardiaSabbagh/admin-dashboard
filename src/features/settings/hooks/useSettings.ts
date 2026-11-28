import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GeneralSettings, NotificationPreferences } from '@/types';
import { queryKeys } from '@/services/api/queryKeys';
import { settingsService } from '../services/settingsService';

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: () => settingsService.get() });
}

export function useUpdateGeneralSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: GeneralSettings) => settingsService.updateGeneral(input),
    onSuccess: (data) => client.setQueryData(queryKeys.settings, data),
  });
}

export function useUpdateNotificationPreferences() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NotificationPreferences) => settingsService.updateNotifications(input),
    onSuccess: (data) => {
      client.setQueryData(queryKeys.settings, data);
      return client.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
