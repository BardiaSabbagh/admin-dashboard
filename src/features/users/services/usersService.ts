import type { Paginated, User, UserRecord } from '@/types';
import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { ApiError, getDb, mutateDb, notFound, respond } from '@/services/mock/db';
import { userAggregates } from '@/features/analytics/services/metrics';
import { matchesSearch, paginate, sortBy } from '@/utils/query';
import type { UserInput, UserListParams, UserSortKey } from '../types';

export interface UsersService {
  list(params: UserListParams): Promise<Paginated<User>>;
  get(id: string): Promise<User>;
  create(input: UserInput): Promise<User>;
  update(id: string, input: Partial<UserInput>): Promise<User>;
  remove(id: string): Promise<void>;
  isEmailTaken(email: string, excludeId?: string): Promise<boolean>;
}

/** Attaches order-derived aggregates so counts always match the orders dataset. */
function withAggregates(records: UserRecord[]): User[] {
  const agg = userAggregates(getDb().orders);
  return records.map((u) => ({ ...u, ...(agg.get(u.id) ?? { totalOrders: 0, totalSpent: 0 }) }));
}

const sortValue: Record<UserSortKey, (u: User) => string | number> = {
  name: (u) => `${u.firstName} ${u.lastName}`,
  email: (u) => u.email,
  phone: (u) => u.phone,
  role: (u) => u.role,
  status: (u) => u.status,
  registrationDate: (u) => u.registrationDate,
  totalOrders: (u) => u.totalOrders,
  totalSpent: (u) => u.totalSpent,
};

function assertUniqueEmail(email: string, excludeId?: string) {
  const taken = getDb().users.some((u) => u.email.toLowerCase() === email.toLowerCase() && u.id !== excludeId);
  if (taken) throw new ApiError('A user with this email address already exists.', 409, 'email');
}

function nextUserId() {
  const max = getDb().users.reduce((m, u) => Math.max(m, Number(u.id.replace(/\D/g, '')) || 0), 0);
  return `USR-${String(max + 1).padStart(4, '0')}`;
}

export const mockUsersService: UsersService = {
  list: (params) =>
    respond(() => {
      let rows = withAggregates(getDb().users).filter((u) =>
        matchesSearch(params.search, [`${u.firstName} ${u.lastName}`, u.email, u.phone, u.id]),
      );
      if (params.role && params.role !== 'all') rows = rows.filter((u) => u.role === params.role);
      if (params.status && params.status !== 'all') rows = rows.filter((u) => u.status === params.status);
      const key = params.sortBy ?? 'registrationDate';
      rows = sortBy(rows, sortValue[key], params.sortDir ?? (params.sortBy ? 'asc' : 'desc'));
      return paginate(rows, params.page, params.pageSize);
    }),

  get: (id) =>
    respond(() => {
      const record = getDb().users.find((u) => u.id === id);
      if (!record) notFound('User', id);
      return withAggregates([record])[0] as User;
    }),

  create: (input) =>
    respond(() =>
      mutateDb((db) => {
        assertUniqueEmail(input.email);
        const now = new Date().toISOString();
        const record: UserRecord = { ...input, email: input.email.trim(), id: nextUserId(), registrationDate: now, lastActive: now };
        db.users.unshift(record);
        db.notifications.unshift({
          id: `NTF-customer-${record.id}`,
          type: 'customer',
          title: 'New customer registered',
          message: `${record.firstName} ${record.lastName} was added by an administrator.`,
          createdAt: now,
          read: false,
          link: `/users/${record.id}`,
        });
        return withAggregates([record])[0] as User;
      }),
    ),

  update: (id, input) =>
    respond(() =>
      mutateDb((db) => {
        const record = db.users.find((u) => u.id === id);
        if (!record) notFound('User', id);
        if (input.email) assertUniqueEmail(input.email, id);
        Object.assign(record, input);
        // Keep denormalised customer info on orders in sync.
        if (input.firstName || input.lastName || input.email) {
          for (const order of db.orders) {
            if (order.userId !== id) continue;
            order.customerName = `${record.firstName} ${record.lastName}`;
            order.customerEmail = record.email;
          }
        }
        return withAggregates([record])[0] as User;
      }),
    ),

  remove: (id) =>
    respond(() =>
      mutateDb((db) => {
        const index = db.users.findIndex((u) => u.id === id);
        if (index === -1) notFound('User', id);
        const orderCount = db.orders.filter((o) => o.userId === id).length;
        if (orderCount > 0) {
          throw new ApiError(
            `This user has ${orderCount} order${orderCount > 1 ? 's' : ''} and cannot be deleted. Deactivate or suspend the account instead.`,
            409,
          );
        }
        db.users.splice(index, 1);
        db.notifications = db.notifications.filter((n) => n.link !== `/users/${id}`);
      }),
    ),

  isEmailTaken: (email, excludeId) =>
    respond(
      () => getDb().users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.id !== excludeId),
      0,
    ),
};

export const restUsersService: UsersService = {
  list: (params) => http('get', '/users', { params }),
  get: (id) => http('get', `/users/${id}`),
  create: (input) => http('post', '/users', { data: input }),
  update: (id, input) => http('patch', `/users/${id}`, { data: input }),
  remove: (id) => http('delete', `/users/${id}`),
  isEmailTaken: (email, excludeId) => http('get', '/users/email-available', { params: { email, excludeId } }),
};

export const usersService: UsersService = env.useMockApi ? mockUsersService : restUsersService;
