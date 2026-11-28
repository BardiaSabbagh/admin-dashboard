import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/SearchInput';
import { ErrorState } from '@/components/feedback/States';
import type { SortState } from '@/components/tables/DataTable';
import { OrdersTable } from '@/features/orders/components/OrdersTable';
import { useOrders } from '@/features/orders/hooks/useOrders';
import type { OrderSortKey } from '@/features/orders/types';

export function RecentOrdersCard() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortState<OrderSortKey>>({ sortBy: 'createdAt', sortDir: 'desc' });
  const { data, isLoading, isFetching, isError, error, refetch } = useOrders({
    search,
    sortBy: sort.sortBy,
    sortDir: sort.sortDir,
    page: 1,
    pageSize: 6,
  });

  return (
    <Card
      title="Recent orders"
      description="Latest orders across all channels"
      actions={
        <>
          <SearchInput value={search} onChange={setSearch} placeholder="Search orders…" className="w-full sm:w-56" />
          <Link to="/orders" className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        </>
      }
      bodyClassName="p-0 pt-4"
    >
      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <OrdersTable rows={data?.data} loading={isLoading} fetching={isFetching} sort={sort} onSortChange={setSort} hideColumns={['items']} />
      )}
    </Card>
  );
}
