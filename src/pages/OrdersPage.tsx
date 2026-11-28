import { useState } from 'react';
import { Download, X } from 'lucide-react';
import type { OrderStatus, PaymentStatus } from '@/types';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/types';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { ErrorState } from '@/components/feedback/States';
import { useUrlState } from '@/hooks/useUrlState';
import { useOrders } from '@/features/orders/hooks/useOrders';
import { OrdersTable } from '@/features/orders/components/OrdersTable';
import { ordersService } from '@/features/orders/services/ordersService';
import type { OrderListParams, OrderSortKey } from '@/features/orders/types';
import { DEFAULT_PAGE_SIZE } from '@/utils/query';
import { fromInputDate } from '@/utils/dateRange';
import { downloadCsv, exportFilename } from '@/utils/csv';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/services/api/errors';

export default function OrdersPage() {
  const [state, setState] = useUrlState({
    search: '',
    orderStatus: 'all',
    paymentStatus: 'all',
    from: '',
    to: '',
    sortBy: '',
    sortDir: '',
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [exporting, setExporting] = useState(false);

  const params: OrderListParams = {
    search: state.search,
    orderStatus: state.orderStatus as OrderStatus | 'all',
    paymentStatus: state.paymentStatus as PaymentStatus | 'all',
    from: state.from ? fromInputDate(state.from)?.toISOString() : undefined,
    to: state.to ? fromInputDate(state.to, true)?.toISOString() : undefined,
    sortBy: (state.sortBy || undefined) as OrderSortKey | undefined,
    sortDir: (state.sortDir || undefined) as 'asc' | 'desc' | undefined,
    page: state.page,
    pageSize: state.pageSize,
  };
  const { data, isLoading, isFetching, isError, error, refetch } = useOrders(params);
  const dateError = state.from && state.to && state.from > state.to ? 'Start date is after end date' : null;
  const hasFilters = state.search || state.orderStatus !== 'all' || state.paymentStatus !== 'all' || state.from || state.to;

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await ordersService.list({ ...params, page: 1, pageSize: 100_000 });
      downloadCsv(exportFilename('orders'), all.data, [
        { header: 'Order ID', value: (o) => o.id },
        { header: 'Date', value: (o) => o.createdAt },
        { header: 'Customer', value: (o) => o.customerName },
        { header: 'Email', value: (o) => o.customerEmail },
        { header: 'Items', value: (o) => o.items.reduce((s, i) => s + i.quantity, 0) },
        { header: 'Subtotal', value: (o) => o.subtotal.toFixed(2) },
        { header: 'Discount', value: (o) => o.discount.toFixed(2) },
        { header: 'Shipping', value: (o) => o.shipping.toFixed(2) },
        { header: 'Total', value: (o) => o.total.toFixed(2) },
        { header: 'Payment method', value: (o) => o.paymentMethod },
        { header: 'Payment status', value: (o) => o.paymentStatus },
        { header: 'Order status', value: (o) => o.orderStatus },
      ]);
      toast.success('Export ready', `${all.data.length} orders exported.`);
    } catch (e) {
      toast.error('Export failed', getErrorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Orders"
        description="Track, fulfil and manage customer orders."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Orders' }]}
        actions={
          <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={exportCsv} loading={exporting}>
            Export CSV
          </Button>
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-border p-4 xl:flex-row xl:items-center">
          <SearchInput
            value={state.search}
            onChange={(search) => setState({ search })}
            placeholder="Search by order ID or customer…"
            className="w-full xl:max-w-xs"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:ml-auto xl:flex xl:items-center">
            <Select
              aria-label="Filter by order status"
              value={state.orderStatus}
              onChange={(e) => setState({ orderStatus: e.target.value })}
              options={[{ value: 'all', label: 'All statuses' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s }))]}
              className="xl:w-40"
            />
            <Select
              aria-label="Filter by payment status"
              value={state.paymentStatus}
              onChange={(e) => setState({ paymentStatus: e.target.value })}
              options={[{ value: 'all', label: 'All payments' }, ...PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))]}
              className="xl:w-40"
            />
            <Input type="date" aria-label="From date" value={state.from} max={state.to || undefined} onChange={(e) => setState({ from: e.target.value })} invalid={!!dateError} />
            <Input type="date" aria-label="To date" value={state.to} min={state.from || undefined} onChange={(e) => setState({ to: e.target.value })} invalid={!!dateError} />
            {hasFilters && (
              <Button
                variant="ghost"
                leftIcon={<X className="h-4 w-4" />}
                onClick={() => setState({ search: '', orderStatus: 'all', paymentStatus: 'all', from: '', to: '' })}
                className="col-span-2 sm:col-span-4 xl:col-span-1"
              >
                Clear
              </Button>
            )}
          </div>
        </div>
        {dateError && (
          <p role="alert" className="border-b border-border px-4 py-2 text-xs text-danger">
            {dateError}
          </p>
        )}

        {isError ? (
          <ErrorState title="Could not load orders" error={error} onRetry={() => refetch()} />
        ) : (
          <>
            <OrdersTable
              rows={data?.data}
              loading={isLoading}
              fetching={isFetching}
              sort={params}
              onSortChange={(s) => setState({ sortBy: s.sortBy ?? '', sortDir: s.sortDir ?? '' })}
              emptyTitle={hasFilters ? 'No orders match your filters' : 'No orders yet'}
            />
            {data && data.total > 0 && (
              <Pagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                onPageChange={(page) => setState({ page })}
                onPageSizeChange={(pageSize) => setState({ pageSize })}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
