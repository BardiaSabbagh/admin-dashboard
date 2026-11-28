import type { Order, Paginated, PaymentStatus } from '@/types';
import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { ApiError, getDb, mutateDb, notFound, respond } from '@/services/mock/db';
import { matchesSearch, paginate, sortBy } from '@/utils/query';
import type { OrderListParams, OrderSortKey, UpdateOrderStatusInput } from '../types';
import { allowedPaymentTransitions, paymentAfterCancel, transitionError } from './orderWorkflow';

export interface OrdersService {
  list(params: OrderListParams): Promise<Paginated<Order>>;
  get(id: string): Promise<Order>;
  updateStatus(id: string, input: UpdateOrderStatusInput): Promise<Order>;
  updatePaymentStatus(id: string, status: PaymentStatus, changedBy: string): Promise<Order>;
}

const sortValue: Record<OrderSortKey, (o: Order) => string | number> = {
  id: (o) => o.id,
  customerName: (o) => o.customerName,
  createdAt: (o) => o.createdAt,
  items: (o) => o.items.reduce((s, i) => s + i.quantity, 0),
  total: (o) => o.total,
  paymentStatus: (o) => o.paymentStatus,
  orderStatus: (o) => o.orderStatus,
};

export function filterOrders(orders: Order[], params: OrderListParams): Order[] {
  const from = params.from ? new Date(params.from).getTime() : -Infinity;
  const to = params.to ? new Date(params.to).getTime() : Infinity;
  return orders.filter((o) => {
    if (!matchesSearch(params.search, [o.id, o.customerName, o.customerEmail])) return false;
    if (params.orderStatus && params.orderStatus !== 'all' && o.orderStatus !== params.orderStatus) return false;
    if (params.paymentStatus && params.paymentStatus !== 'all' && o.paymentStatus !== params.paymentStatus) return false;
    if (params.userId && o.userId !== params.userId) return false;
    if (params.productId && !o.items.some((i) => i.productId === params.productId)) return false;
    const t = new Date(o.createdAt).getTime();
    return t >= from && t <= to;
  });
}

export const mockOrdersService: OrdersService = {
  list: (params) =>
    respond(() => {
      const rows = filterOrders(getDb().orders, params);
      const key = params.sortBy ?? 'createdAt';
      return paginate(sortBy(rows, sortValue[key], params.sortDir ?? 'desc'), params.page, params.pageSize);
    }),

  get: (id) =>
    respond(() => {
      const order = getDb().orders.find((o) => o.id === id);
      if (!order) notFound('Order', id);
      return order;
    }),

  updateStatus: (id, input) =>
    respond(() =>
      mutateDb((db) => {
        const order = db.orders.find((o) => o.id === id);
        if (!order) notFound('Order', id);
        const error = transitionError(order, input.status);
        if (error) throw new ApiError(error, 422);
        const now = new Date().toISOString();

        if (input.status === 'Cancelled') {
          const previousPayment = order.paymentStatus;
          order.paymentStatus = paymentAfterCancel(order.paymentStatus);
          // Return reserved items to inventory.
          for (const item of order.items) {
            const product = db.products.find((p) => p.id === item.productId);
            if (product) {
              product.stock += item.quantity;
              product.updatedAt = now;
            }
          }
          if (previousPayment === 'Paid') {
            db.notifications.unshift({
              id: `NTF-payment-${order.id}-${Date.now()}`,
              type: 'payment',
              title: 'Payment refunded',
              message: `${order.id} was cancelled and ${order.customerName} has been refunded.`,
              createdAt: now,
              read: false,
              link: `/orders/${order.id}`,
            });
          }
        }

        order.orderStatus = input.status;
        order.updatedAt = now;
        order.statusHistory.push({
          status: input.status,
          date: now,
          note: input.note?.trim() || undefined,
          changedBy: input.changedBy,
        });
        return order;
      }),
    ),

  updatePaymentStatus: (id, status, changedBy) =>
    respond(() =>
      mutateDb((db) => {
        const order = db.orders.find((o) => o.id === id);
        if (!order) notFound('Order', id);
        if (!allowedPaymentTransitions(order).includes(status)) {
          throw new ApiError(`Cannot change payment from ${order.paymentStatus} to ${status}.`, 422);
        }
        const now = new Date().toISOString();
        order.paymentStatus = status;
        order.updatedAt = now;
        order.statusHistory.push({
          status: order.orderStatus,
          date: now,
          note: `Payment marked as ${status}`,
          changedBy,
        });
        return order;
      }),
    ),
};

export const restOrdersService: OrdersService = {
  list: (params) => http('get', '/orders', { params }),
  get: (id) => http('get', `/orders/${id}`),
  updateStatus: (id, input) => http('patch', `/orders/${id}/status`, { data: input }),
  updatePaymentStatus: (id, status, changedBy) => http('patch', `/orders/${id}/payment`, { data: { status, changedBy } }),
};

export const ordersService: OrdersService = env.useMockApi ? mockOrdersService : restOrdersService;
