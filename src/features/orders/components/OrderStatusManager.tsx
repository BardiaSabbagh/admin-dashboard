import { useState } from 'react';
import { ArrowRight, Ban, CheckCircle2, CreditCard, PackageCheck, Truck } from 'lucide-react';
import type { Order, OrderStatus, PaymentStatus } from '@/types';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/modals/ConfirmDialog';
import { OrderStatusBadge } from '@/components/ui/StatusBadge';
import { useAuthStore } from '@/stores/authStore';
import { useUpdateOrderStatus, useUpdatePaymentStatus } from '../hooks/useOrders';
import { allowedPaymentTransitions, allowedTransitions, ORDER_TRANSITIONS } from '../services/orderWorkflow';

const ACTION_META: Record<OrderStatus, { label: string; icon: JSX.Element; variant: 'primary' | 'outline' | 'danger' }> = {
  Pending: { label: 'Mark pending', icon: <ArrowRight className="h-4 w-4" />, variant: 'outline' },
  Processing: { label: 'Start processing', icon: <PackageCheck className="h-4 w-4" />, variant: 'primary' },
  Shipped: { label: 'Mark as shipped', icon: <Truck className="h-4 w-4" />, variant: 'primary' },
  Delivered: { label: 'Mark as delivered', icon: <CheckCircle2 className="h-4 w-4" />, variant: 'primary' },
  Cancelled: { label: 'Cancel order', icon: <Ban className="h-4 w-4" />, variant: 'danger' },
};

export function OrderStatusManager({ order }: { order: Order }) {
  const user = useAuthStore((s) => s.user);
  const changedBy = user ? `${user.firstName} ${user.lastName}` : 'Admin';
  const [target, setTarget] = useState<OrderStatus | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<PaymentStatus | null>(null);
  const [note, setNote] = useState('');
  const updateStatus = useUpdateOrderStatus();
  const updatePayment = useUpdatePaymentStatus();

  const next = allowedTransitions(order);
  const blocked = ORDER_TRANSITIONS[order.orderStatus].filter((s) => !next.includes(s));
  const paymentNext = allowedPaymentTransitions(order);
  const terminal = ORDER_TRANSITIONS[order.orderStatus].length === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-fg-muted">Current status</span>
        <OrderStatusBadge status={order.orderStatus} />
      </div>

      {terminal ? (
        <p className="rounded-lg bg-surface-muted/70 p-3 text-sm text-fg-muted">
          This order is <strong className="text-fg">{order.orderStatus.toLowerCase()}</strong>. No further status changes are possible.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {next.map((status) => (
            <Button
              key={status}
              variant={ACTION_META[status].variant}
              leftIcon={ACTION_META[status].icon}
              onClick={() => {
                setNote('');
                setTarget(status);
              }}
              className="w-full"
            >
              {ACTION_META[status].label}
            </Button>
          ))}
          {blocked.length > 0 && (
            <p className="text-xs text-warning-fg">
              {blocked.join(' / ')} requires captured payment. Mark the payment as paid first.
            </p>
          )}
        </div>
      )}

      {paymentNext.length > 0 && (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-xs font-medium text-fg-muted">Payment</p>
          <div className="flex flex-wrap gap-2">
            {paymentNext.map((p) => (
              <Button key={p} size="sm" variant="outline" leftIcon={<CreditCard className="h-3.5 w-3.5" />} onClick={() => setPaymentTarget(p)}>
                Mark as {p.toLowerCase()}
              </Button>
            ))}
          </div>
        </div>
      )}

      {target && (
        <ConfirmDialog
          open
          tone={target === 'Cancelled' ? 'danger' : 'primary'}
          title={`${ACTION_META[target].label}?`}
          description={
            target === 'Cancelled' ? (
              <>
                Cancel <strong className="text-fg">{order.id}</strong>? Items will be returned to stock
                {order.paymentStatus === 'Paid' ? ' and the customer will be refunded' : ''}. This cannot be undone.
              </>
            ) : (
              <>
                Change <strong className="text-fg">{order.id}</strong> from {order.orderStatus} to <strong className="text-fg">{target}</strong>?
              </>
            )
          }
          confirmLabel={ACTION_META[target].label}
          loading={updateStatus.isPending}
          onCancel={() => setTarget(null)}
          onConfirm={() =>
            updateStatus.mutate(
              { id: order.id, input: { status: target, note, changedBy } },
              { onSettled: () => setTarget(null) },
            )
          }
        >
          <label className="block text-xs font-medium text-fg">
            Note (optional)
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={target === 'Shipped' ? 'Carrier and tracking number' : 'Visible in the status history'}
              className="mt-1 min-h-[64px]"
              maxLength={200}
            />
          </label>
        </ConfirmDialog>
      )}

      {paymentTarget && (
        <ConfirmDialog
          open
          tone={paymentTarget === 'Failed' ? 'danger' : 'primary'}
          title="Update payment status"
          description={
            <>
              Mark payment for <strong className="text-fg">{order.id}</strong> as <strong className="text-fg">{paymentTarget}</strong>?
            </>
          }
          confirmLabel={`Mark as ${paymentTarget.toLowerCase()}`}
          loading={updatePayment.isPending}
          onCancel={() => setPaymentTarget(null)}
          onConfirm={() =>
            updatePayment.mutate({ id: order.id, status: paymentTarget, changedBy }, { onSettled: () => setPaymentTarget(null) })
          }
        />
      )}
    </div>
  );
}
