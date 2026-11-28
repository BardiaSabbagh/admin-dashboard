import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PaymentStatus } from '@/types';
import { invalidateDomain, queryKeys } from '@/services/api/queryKeys';
import { getErrorMessage } from '@/services/api/errors';
import { toast } from '@/stores/toastStore';
import { ordersService } from '../services/ordersService';
import type { OrderListParams, UpdateOrderStatusInput } from '../types';

export function useOrders(params: OrderListParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.orders.list(params),
    queryFn: () => ordersService.list(params),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id ?? ''),
    queryFn: () => ordersService.get(id as string),
    enabled: Boolean(id),
  });
}

export function useUpdateOrderStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateOrderStatusInput }) => ordersService.updateStatus(id, input),
    onSuccess: (order) => {
      toast.success('Order updated', `${order.id} is now ${order.orderStatus}.`);
      return invalidateDomain(client, 'orders');
    },
    onError: (error) => toast.error('Could not update order', getErrorMessage(error)),
  });
}

export function useUpdatePaymentStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, changedBy }: { id: string; status: PaymentStatus; changedBy: string }) =>
      ordersService.updatePaymentStatus(id, status, changedBy),
    onSuccess: (order) => {
      toast.success('Payment updated', `${order.id} payment is now ${order.paymentStatus}.`);
      return invalidateDomain(client, 'orders');
    },
    onError: (error) => toast.error('Could not update payment', getErrorMessage(error)),
  });
}
