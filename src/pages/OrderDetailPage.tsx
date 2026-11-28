import { Link, useParams } from 'react-router-dom';
import { CalendarDays, CreditCard, Hash, Mail, MapPin, Phone, User as UserIcon } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { InfoList } from '@/components/ui/InfoList';
import { ProductImage } from '@/components/ui/ProductImage';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/ui/StatusBadge';
import { ErrorState, Skeleton } from '@/components/feedback/States';
import { ApiError } from '@/services/api/errors';
import { useOrder } from '@/features/orders/hooks/useOrders';
import { useUser } from '@/features/users/hooks/useUsers';
import { OrderStatusManager } from '@/features/orders/components/OrderStatusManager';
import { formatCurrency, formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import { EntityNotFound } from './NotFoundPage';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { data: order, isLoading, isError, error, refetch } = useOrder(id);
  const { data: customer } = useUser(order?.userId);

  if (isError && error instanceof ApiError && error.status === 404) {
    return <EntityNotFound entity="Order" id={id} backTo="/orders" backLabel="Back to orders" />;
  }
  if (isError) return <div className="card"><ErrorState error={error} onRetry={() => refetch()} /></div>;

  return (
    <>
      <PageHeader
        documentTitle={id}
        title={
          order ? (
            <span className="flex flex-wrap items-center gap-3">
              Order {order.id}
              <OrderStatusBadge status={order.orderStatus} />
            </span>
          ) : (
            <Skeleton className="h-8 w-56" />
          )
        }
        description={order ? `Placed ${formatDateTime(order.createdAt)} · Last updated ${formatDateTime(order.updatedAt)}` : undefined}
        breadcrumbs={[{ label: 'Orders', to: '/orders' }, { label: id ?? '' }]}
      />

      {isLoading || !order ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-96" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <Card title="Products" description={`${order.items.length} line item${order.items.length > 1 ? 's' : ''}`} bodyClassName="p-0 pt-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <caption className="sr-only">Order items</caption>
                  <thead>
                    <tr className="border-b border-border bg-surface-muted/50 text-left text-xs uppercase tracking-wide text-fg-muted">
                      <th scope="col" className="px-5 py-3 font-medium">Product</th>
                      <th scope="col" className="px-5 py-3 font-medium">SKU</th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">Qty</th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">Unit price</th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.productId} className="border-b border-border last:border-0">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <ProductImage src={item.productImage} alt={item.productName} className="h-11 w-11" />
                            <Link to={`/products/${item.productId}`} className="font-medium text-fg hover:text-primary hover:underline">
                              {item.productName}
                            </Link>
                          </div>
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-fg-muted">{item.sku}</td>
                        <td className="tabular px-5 py-3 text-right">{item.quantity}</td>
                        <td className="tabular px-5 py-3 text-right">{formatCurrency(item.unitPrice)}</td>
                        <td className="tabular px-5 py-3 text-right font-medium">{formatCurrency(item.totalPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <dl className="ml-auto max-w-xs space-y-2 border-t border-border p-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Subtotal</dt>
                  <dd className="tabular">{formatCurrency(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Discount</dt>
                  <dd className="tabular text-success-fg">{order.discount ? `−${formatCurrency(order.discount)}` : formatCurrency(0)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Shipping</dt>
                  <dd className="tabular">{order.shipping ? formatCurrency(order.shipping) : 'Free'}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular">{formatCurrency(order.total)}</dd>
                </div>
              </dl>
            </Card>

            <Card title="Status history">
              <ol className="relative space-y-5 border-l border-border pl-6">
                {[...order.statusHistory].reverse().map((h, i) => (
                  <li key={`${h.status}-${h.date}-${i}`} className="relative">
                    <span
                      className={cn(
                        'absolute -left-[31px] top-0.5 h-3.5 w-3.5 rounded-full border-2 border-surface',
                        i === 0 ? 'bg-primary ring-4 ring-primary/15' : 'bg-border',
                      )}
                      aria-hidden
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <OrderStatusBadge status={h.status} />
                      <span className="text-xs text-fg-muted">{formatDateTime(h.date)}</span>
                    </div>
                    {h.note && <p className="mt-1 text-sm text-fg">{h.note}</p>}
                    <p className="mt-0.5 text-xs text-fg-muted">by {h.changedBy}</p>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div className="space-y-6">
            <Card title="Manage order">
              <OrderStatusManager order={order} />
            </Card>
            <Card title="Order information">
              <InfoList
                items={[
                  { label: 'Order ID', value: <span className="font-mono">{order.id}</span>, icon: <Hash /> },
                  { label: 'Order date', value: formatDateTime(order.createdAt), icon: <CalendarDays /> },
                  { label: 'Payment method', value: order.paymentMethod, icon: <CreditCard /> },
                  {
                    label: 'Status',
                    value: (
                      <span className="flex flex-wrap gap-2">
                        <OrderStatusBadge status={order.orderStatus} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </span>
                    ),
                  },
                ]}
              />
            </Card>
            <Card
              title="Customer"
              actions={
                <Link to={`/users/${order.userId}`} className="text-sm font-medium text-primary hover:underline">
                  View profile
                </Link>
              }
            >
              <InfoList
                items={[
                  { label: 'Name', value: order.customerName, icon: <UserIcon /> },
                  { label: 'Email', value: <a href={`mailto:${order.customerEmail}`} className="text-primary hover:underline">{order.customerEmail}</a>, icon: <Mail /> },
                  { label: 'Phone', value: customer?.phone ?? '—', icon: <Phone /> },
                  {
                    label: 'Shipping address',
                    value: (
                      <>
                        {order.shippingAddress.street}
                        <br />
                        {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
                        <br />
                        {order.shippingAddress.country}
                      </>
                    ),
                    icon: <MapPin />,
                  },
                ]}
              />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
