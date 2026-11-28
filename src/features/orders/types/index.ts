import type { ListParams, OrderStatus, PaymentStatus } from '@/types';

export type { Order, OrderItem, OrderStatus, PaymentStatus, StatusHistoryEntry } from '@/types';

export type OrderSortKey = 'id' | 'customerName' | 'createdAt' | 'items' | 'total' | 'paymentStatus' | 'orderStatus';

export interface OrderListParams extends ListParams<OrderSortKey> {
  orderStatus?: OrderStatus | 'all';
  paymentStatus?: PaymentStatus | 'all';
  userId?: string;
  productId?: string;
  /** ISO date strings (inclusive). */
  from?: string;
  to?: string;
}

export interface UpdateOrderStatusInput {
  status: OrderStatus;
  note?: string;
  changedBy: string;
}
