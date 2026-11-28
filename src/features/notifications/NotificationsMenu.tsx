import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, CreditCard, PackageX, ShoppingCart, UserPlus } from 'lucide-react';
import type { AppNotification, NotificationType } from '@/types';
import { Dropdown } from '@/components/ui/Dropdown';
import { Spinner } from '@/components/feedback/States';
import { queryKeys } from '@/services/api/queryKeys';
import { formatRelative } from '@/utils/format';
import { cn } from '@/utils/cn';
import { notificationsService } from './notificationsService';

const ICONS: Record<NotificationType, { icon: typeof Bell; className: string }> = {
  order: { icon: ShoppingCart, className: 'bg-primary-soft/70 text-primary-fg' },
  stock: { icon: PackageX, className: 'bg-warning-soft/70 text-warning-fg' },
  payment: { icon: CreditCard, className: 'bg-danger-soft/70 text-danger-fg' },
  customer: { icon: UserPlus, className: 'bg-success-soft/70 text-success-fg' },
};

export function NotificationsMenu() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: () => notificationsService.list(),
    refetchInterval: 60_000,
  });

  const setRead = (predicate: (n: AppNotification) => boolean) =>
    client.setQueryData<AppNotification[]>(queryKeys.notifications, (old) => old?.map((n) => (predicate(n) ? { ...n, read: true } : n)));

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsService.markRead(id),
    onMutate: (id) => setRead((n) => n.id === id),
  });
  const markAll = useMutation({
    mutationFn: () => notificationsService.markAllRead(),
    onMutate: () => setRead(() => true),
  });

  const unread = data?.filter((n) => !n.read).length ?? 0;

  return (
    <Dropdown
      label="Notifications"
      className="w-[calc(100vw-2rem)] max-w-sm p-0 sm:w-96"
      trigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          className="relative flex h-10 w-10 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
        >
          <Bell className="h-5 w-5" aria-hidden />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-semibold text-fg">Notifications</p>
            <button
              type="button"
              onClick={() => markAll.mutate()}
              disabled={unread === 0}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary-soft/40 disabled:pointer-events-none disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden /> Mark all as read
            </button>
          </div>
          <div className="scrollbar-thin max-h-[60vh] overflow-y-auto">
            {isLoading && <Spinner label="Loading notifications" />}
            {isError && <p className="px-4 py-8 text-center text-sm text-fg-muted">Could not load notifications.</p>}
            {data && data.length === 0 && (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto h-6 w-6 text-fg-muted" aria-hidden />
                <p className="mt-2 text-sm font-medium text-fg">You're all caught up</p>
                <p className="text-xs text-fg-muted">New notifications will appear here.</p>
              </div>
            )}
            <ul>
              {data?.map((n) => {
                const { icon: Icon, className } = ICONS[n.type];
                return (
                  <li key={n.id} className="border-b border-border last:border-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.read) markRead.mutate(n.id);
                        close();
                        navigate(n.link);
                      }}
                      className={cn('flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted/70', !n.read && 'bg-primary-soft/20')}
                    >
                      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', className)}>
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-fg">{n.title}</span>
                          {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                        </span>
                        <span className="mt-0.5 block text-xs text-fg-muted">{n.message}</span>
                        <span className="mt-1 block text-[11px] text-fg-muted">{formatRelative(n.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </Dropdown>
  );
}
