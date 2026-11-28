import type { Order, OrderStatus, PaymentStatus } from '@/types';

/** Allowed order status transitions. Delivered and Cancelled are terminal. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

export function allowedTransitions(order: Pick<Order, 'orderStatus' | 'paymentStatus'>): OrderStatus[] {
  return ORDER_TRANSITIONS[order.orderStatus].filter((next) => {
    // An order cannot be fulfilled until payment has been captured.
    if (next === 'Processing' || next === 'Shipped') return order.paymentStatus === 'Paid';
    return true;
  });
}

export function transitionError(order: Pick<Order, 'orderStatus' | 'paymentStatus'>, next: OrderStatus): string | null {
  if (order.orderStatus === next) return `Order is already ${next}.`;
  if (!ORDER_TRANSITIONS[order.orderStatus].includes(next)) {
    return `Cannot change status from ${order.orderStatus} to ${next}.`;
  }
  if ((next === 'Processing' || next === 'Shipped') && order.paymentStatus !== 'Paid') {
    return `Payment must be captured before the order can move to ${next}.`;
  }
  return null;
}

/** Payment status that results from cancelling an order. */
export function paymentAfterCancel(current: PaymentStatus): PaymentStatus {
  return current === 'Paid' ? 'Refunded' : current === 'Pending' ? 'Failed' : current;
}

export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  Pending: ['Paid', 'Failed'],
  Failed: ['Paid'],
  Paid: [],
  Refunded: [],
};

export function allowedPaymentTransitions(order: Pick<Order, 'orderStatus' | 'paymentStatus'>): PaymentStatus[] {
  if (order.orderStatus === 'Cancelled') return [];
  return PAYMENT_TRANSITIONS[order.paymentStatus];
}

export function isImportantTransition(next: OrderStatus) {
  return next === 'Cancelled' || next === 'Delivered';
}
