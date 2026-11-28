import type { GeneralSettings, NotificationPreferences, StoreSettings } from '@/types';
import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { ApiError, getDb, mutateDb, resetDb, respond } from '@/services/mock/db';

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface SettingsService {
  get(): Promise<StoreSettings>;
  updateGeneral(input: GeneralSettings): Promise<StoreSettings>;
  updateNotifications(input: NotificationPreferences): Promise<StoreSettings>;
  /** Demo only — see README "Security limitations". Nothing is stored. */
  changePassword(input: ChangePasswordInput): Promise<void>;
  resetDemoData(): Promise<void>;
}

export const mockSettingsService: SettingsService = {
  get: () => respond(() => getDb().settings, 150),
  updateGeneral: (input) =>
    respond(() =>
      mutateDb((db) => {
        db.settings.general = { ...input };
        return db.settings;
      }),
    ),
  updateNotifications: (input) =>
    respond(() =>
      mutateDb((db) => {
        db.settings.notifications = { ...input };
        return db.settings;
      }),
    ),
  changePassword: (input) =>
    respond(() => {
      // The mock cannot verify the current password: there is no server and no stored password.
      if (input.currentPassword === input.newPassword) {
        throw new ApiError('New password must be different from the current password.', 422, 'newPassword');
      }
    }),
  resetDemoData: () =>
    respond(() => {
      resetDb();
    }),
};

export const restSettingsService: SettingsService = {
  get: () => http('get', '/settings'),
  updateGeneral: (input) => http('put', '/settings/general', { data: input }),
  updateNotifications: (input) => http('put', '/settings/notifications', { data: input }),
  changePassword: (input) => http('post', '/auth/change-password', { data: input }),
  resetDemoData: () => Promise.reject(new ApiError('Not available with a real backend.', 400)),
};

export const settingsService: SettingsService = env.useMockApi ? mockSettingsService : restSettingsService;
