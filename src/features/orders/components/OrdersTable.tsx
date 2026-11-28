import { Link, useNavigate } from 'react-router-dom';
import { Eye, ShoppingCart } from 'lucide-react';
import type { Order } from '@/types';
import { DataTable, type Column, type SortState } from '@/components/tables/DataTable';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/feedback/States';
import { formatCurrency, formatDate } from '@/utils/format';
import type { OrderSortKey } from '../types';

export interface OrdersTableProps {
  rows?: Order[];
  loading?: boolean;
  fetching?: boolean;
  sort?: SortState<OrderSortKey>;
  onSortChange?: (sort: SortState<OrderSortKey>) => void;
  hideColumns?: ('items' | 'customer')[];
  emptyTitle?: string;
  emptyDescription?: string;
}

export function OrdersTable({ rows, loading, fetching, sort, onSortChange, hideColumns = [], emptyTitle, emptyDescription }: OrdersTableProps) {
  const navigate = useNavigate();

  const columns: Column<Order, OrderSortKey>[] = [
    {
      id: 'id',
      header: 'Order ID',
      sortKey: 'id',
      cell: (o) => (
        <Link to={`/orders/${o.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-primary hover:underline">
          {o.id}
        </Link>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      sortKey: 'customerName',
      cell: (o) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-fg">{o.customerName}</p>
          <p className="truncate text-xs text-fg-muted">{o.customerEmail}</p>
        </div>
      ),
    },
    { id: 'date', header: 'Date', sortKey: 'createdAt', cell: (o) => <span className="whitespace-nowrap text-fg-muted">{formatDate(o.createdAt)}</span> },
    {
      id: 'items',
      header: 'Items',
      sortKey: 'items',
      align: 'right',
      cell: (o) => <span className="tabular">{o.items.reduce((s, i) => s + i.quantity, 0)}</span>,
    },
    { id: 'total', header: 'Amount', sortKey: 'total', align: 'right', cell: (o) => <span className="tabular font-medium">{formatCurrency(o.total)}</span> },
    { id: 'payment', header: 'Payment', sortKey: 'paymentStatus', cell: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
    { id: 'status', header: 'Status', sortKey: 'orderStatus', cell: (o) => <OrderStatusBadge status={o.orderStatus} /> },
    {
      id: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (o) => (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`View order ${o.id}`}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/orders/${o.id}`);
          }}
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      caption="Orders"
      columns={columns.filter((c) => !hideColumns.includes(c.id as 'items' | 'customer'))}
      rows={rows}
      rowKey={(o) => o.id}
      loading={loading}
      fetching={fetching}
      sort={sort}
      onSortChange={onSortChange}
      onRowClick={(o) => navigate(`/orders/${o.id}`)}
      skeletonRows={6}
      empty={
        <EmptyState
          icon={<ShoppingCart className="h-5 w-5" />}
          title={emptyTitle ?? 'No orders found'}
          description={emptyDescription ?? 'Try adjusting your search or filters.'}
        />
      }
    />
  );
}
