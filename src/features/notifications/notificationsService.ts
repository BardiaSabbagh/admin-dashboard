import type { AppNotification } from '@/types';
import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { getDb, mutateDb, respond } from '@/services/mock/db';

export interface NotificationsService {
  list(): Promise<AppNotification[]>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
}

export const mockNotificationsService: NotificationsService = {
  // Only notification types enabled in Settings → Notifications are returned.
  list: () =>
    respond(() => {
      const { notifications, settings } = getDb();
      return notifications.filter((n) => settings.notifications[n.type]).slice(0, 30);
    }, 150),
  markRead: (id) =>
    respond(
      () =>
        mutateDb((db) => {
          const n = db.notifications.find((x) => x.id === id);
          if (n) n.read = true;
        }),
      100,
    ),
  markAllRead: () =>
    respond(
      () =>
        mutateDb((db) => {
          db.notifications.forEach((n) => {
            if (db.settings.notifications[n.type]) n.read = true;
          });
        }),
      100,
    ),
};

export const restNotificationsService: NotificationsService = {
  list: () => http('get', '/notifications'),
  markRead: (id) => http('post', `/notifications/${id}/read`),
  markAllRead: () => http('post', '/notifications/read-all'),
};

export const notificationsService: NotificationsService = env.useMockApi ? mockNotificationsService : restNotificationsService;
