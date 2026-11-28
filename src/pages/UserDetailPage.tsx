import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Clock, Mail, MapPin, Phone, ShoppingBag, UserPlus } from 'lucide-react';
import type { Order } from '@/types';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { RoleBadge, UserStatusBadge } from '@/components/ui/StatusBadge';
import { InfoList, StatTile } from '@/components/ui/InfoList';
import { Pagination } from '@/components/ui/Pagination';
import { ErrorState, Skeleton } from '@/components/feedback/States';
import { ApiError } from '@/services/api/errors';
import { useUser } from '@/features/users/hooks/useUsers';
import { UserActions } from '@/features/users/components/UserActions';
import { UserFormModal } from '@/features/users/components/UserFormModal';
import { useOrders } from '@/features/orders/hooks/useOrders';
import { OrdersTable } from '@/features/orders/components/OrdersTable';
import { isRevenueOrder } from '@/features/analytics/services/metrics';
import { formatCurrency, formatDate, formatDateTime, formatRelative } from '@/utils/format';
import { EntityNotFound } from './NotFoundPage';

interface ActivityEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  icon: JSX.Element;
}

function buildActivity(orders: Order[], registrationDate: string): ActivityEvent[] {
  const events: ActivityEvent[] = [];
  for (const o of orders.slice(0, 6)) {
    for (const h of o.statusHistory) {
      events.push({
        id: `${o.id}-${h.status}-${h.date}`,
        date: h.date,
        title: h.status === 'Pending' ? `Placed order ${o.id}` : `${o.id} ${h.status.toLowerCase()}`,
        description: h.status === 'Pending' ? `${formatCurrency(o.total)} · ${o.items.length} item(s)` : (h.note ?? `Updated by ${h.changedBy}`),
        icon: <ShoppingBag className="h-3.5 w-3.5" />,
      });
    }
  }
  events.sort((a, b) => b.date.localeCompare(a.date));
  const recent = events.slice(0, 8);
  recent.push({ id: 'registered', date: registrationDate, title: 'Account created', description: formatDate(registrationDate), icon: <UserPlus className="h-3.5 w-3.5" /> });
  return recent;
}

export default function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [page, setPage] = useState(1);
  const { data: user, isLoading, isError, error, refetch } = useUser(id);
  const orders = useOrders({ userId: id, page, pageSize: 5, sortBy: 'createdAt', sortDir: 'desc' }, { enabled: Boolean(user) });
  const allOrders = useOrders({ userId: id, page: 1, pageSize: 1000, sortBy: 'createdAt', sortDir: 'desc' }, { enabled: Boolean(user) });

  const stats = useMemo(() => {
    const list = allOrders.data?.data ?? [];
    const paid = list.filter(isRevenueOrder);
    return {
      averageOrder: paid.length ? paid.reduce((s, o) => s + o.total, 0) / paid.length : 0,
      lastOrder: list[0]?.createdAt,
      cancelled: list.filter((o) => o.orderStatus === 'Cancelled').length,
    };
  }, [allOrders.data]);

  if (isError && error instanceof ApiError && error.status === 404) {
    return <EntityNotFound entity="User" id={id} backTo="/users" backLabel="Back to users" />;
  }
  if (isError) return <div className="card"><ErrorState error={error} onRetry={() => refetch()} /></div>;

  const name = user ? `${user.firstName} ${user.lastName}` : 'User';

  return (
    <>
      <PageHeader
        documentTitle={name}
        title={
          isLoading || !user ? (
            <Skeleton className="h-8 w-56" />
          ) : (
            <span className="flex flex-wrap items-center gap-3">
              {name}
              <UserStatusBadge status={user.status} />
            </span>
          )
        }
        description={user ? `${user.id} · Customer since ${formatDate(user.registrationDate)}` : undefined}
        breadcrumbs={[{ label: 'Users', to: '/users' }, { label: user ? name : (id ?? '') }]}
        actions={user && <UserActions user={user} variant="buttons" onEdit={() => setEditOpen(true)} onDeleted={() => navigate('/users')} />}
      />

      {isLoading || !user ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80" />
          <Skeleton className="h-80 lg:col-span-2" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <Card>
              <div className="flex flex-col items-center text-center">
                <Avatar name={name} src={user.avatar} size="lg" />
                <p className="mt-3 text-base font-semibold text-fg">{name}</p>
                <p className="text-sm text-fg-muted">{user.email}</p>
                <div className="mt-3 flex gap-2">
                  <RoleBadge role={user.role} />
                  <UserStatusBadge status={user.status} />
                </div>
              </div>
            </Card>
            <Card title="Contact information">
              <InfoList
                items={[
                  { label: 'Email', value: <a href={`mailto:${user.email}`} className="text-primary hover:underline">{user.email}</a>, icon: <Mail /> },
                  { label: 'Phone', value: user.phone, icon: <Phone /> },
                  {
                    label: 'Address',
                    value: (
                      <>
                        {user.address.street}
                        <br />
                        {user.address.city}, {user.address.state} {user.address.postalCode}
                        <br />
                        {user.address.country}
                      </>
                    ),
                    icon: <MapPin />,
                  },
                ]}
              />
            </Card>
            <Card title="Account">
              <InfoList
                items={[
                  { label: 'Registration date', value: formatDateTime(user.registrationDate), icon: <CalendarDays /> },
                  { label: 'Last active', value: `${formatRelative(user.lastActive)} · ${formatDate(user.lastActive)}`, icon: <Clock /> },
                ]}
              />
            </Card>
          </div>

          <div className="min-w-0 space-y-6 lg:col-span-2">
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatTile label="Total orders" value={user.totalOrders} sub={stats.cancelled ? `${stats.cancelled} cancelled` : 'No cancellations'} />
              <StatTile label="Total spent" value={formatCurrency(user.totalSpent)} sub="Paid, non-cancelled" />
              <StatTile label="Average order" value={formatCurrency(stats.averageOrder)} />
              <StatTile label="Last order" value={stats.lastOrder ? formatRelative(stats.lastOrder) : '—'} sub={stats.lastOrder ? formatDate(stats.lastOrder) : 'No orders yet'} />
            </div>

            <Card title="Recent orders" description={`${user.totalOrders} order${user.totalOrders === 1 ? '' : 's'} in total`} bodyClassName="p-0 pt-4">
              <OrdersTable
                rows={orders.data?.data}
                loading={orders.isLoading}
                fetching={orders.isFetching}
                hideColumns={['customer']}
                emptyTitle="No orders yet"
                emptyDescription="This user hasn't placed any orders."
              />
              {orders.data && orders.data.total > orders.data.pageSize && (
                <Pagination page={orders.data.page} pageSize={orders.data.pageSize} total={orders.data.total} onPageChange={setPage} />
              )}
            </Card>

            <Card title="Customer activity">
              {allOrders.isLoading ? (
                <Skeleton className="h-40" />
              ) : (
                <ol className="relative space-y-5 border-l border-border pl-6">
                  {buildActivity(allOrders.data?.data ?? [], user.registrationDate).map((e) => (
                    <li key={e.id} className="relative">
                      <span className="absolute -left-[33px] flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-fg-muted">
                        {e.icon}
                      </span>
                      <p className="text-sm font-medium text-fg">{e.title}</p>
                      <p className="text-xs text-fg-muted">
                        {e.description} · {formatDateTime(e.date)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
        </div>
      )}

      <UserFormModal open={editOpen} user={user} onClose={() => setEditOpen(false)} />
    </>
  );
}
