import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Barcode, CalendarDays, FolderTree, Star, Tag } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { InfoList, StatTile } from '@/components/ui/InfoList';
import { ProductImage } from '@/components/ui/ProductImage';
import { ProductStatusBadge, StockBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { ErrorState, Skeleton } from '@/components/feedback/States';
import { ApiError } from '@/services/api/errors';
import { useProduct } from '@/features/products/hooks/useProducts';
import { ProductActions } from '@/features/products/components/ProductActions';
import { ProductFormModal } from '@/features/products/components/ProductFormModal';
import { StockAdjustModal } from '@/features/products/components/StockAdjustModal';
import { useOrders } from '@/features/orders/hooks/useOrders';
import { OrdersTable } from '@/features/orders/components/OrdersTable';
import { isRevenueOrder, stockStatus } from '@/features/analytics/services/metrics';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';
import { cn } from '@/utils/cn';
import { EntityNotFound } from './NotFoundPage';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [page, setPage] = useState(1);
  const { data: product, isLoading, isError, error, refetch } = useProduct(id);
  const orders = useOrders({ productId: id, page, pageSize: 5 }, { enabled: Boolean(product) });
  const allOrders = useOrders({ productId: id, page: 1, pageSize: 100_000 }, { enabled: Boolean(product) });

  const sales = useMemo(() => {
    let units = 0;
    let revenue = 0;
    for (const o of allOrders.data?.data ?? []) {
      if (!isRevenueOrder(o)) continue;
      for (const item of o.items) {
        if (item.productId !== id) continue;
        units += item.quantity;
        revenue += item.totalPrice;
      }
    }
    return { units, revenue, orders: allOrders.data?.total ?? 0 };
  }, [allOrders.data, id]);

  if (isError && error instanceof ApiError && error.status === 404) {
    return <EntityNotFound entity="Product" id={id} backTo="/products" backLabel="Back to products" />;
  }
  if (isError) return <div className="card"><ErrorState error={error} onRetry={() => refetch()} /></div>;

  const stockLevel = product ? stockStatus(product) : 'In stock';
  const stockPct = product ? Math.min(100, (product.stock / Math.max(product.lowStockThreshold * 4, 1)) * 100) : 0;

  return (
    <>
      <PageHeader
        documentTitle={product?.name ?? id}
        title={product ? product.name : <Skeleton className="h-8 w-72" />}
        description={product ? `${product.brand} · ${product.categoryName}` : undefined}
        breadcrumbs={[{ label: 'Products', to: '/products' }, { label: product?.name ?? id ?? '' }]}
        actions={
          product && (
            <ProductActions product={product} variant="buttons" onEdit={() => setEditOpen(true)} onStock={() => setStockOpen(true)} onDeleted={() => navigate('/products')} />
          )
        }
      />

      {isLoading || !product ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96" />
          <Skeleton className="h-96 lg:col-span-2" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <Card bodyClassName="p-4">
              <ProductImage src={product.image} alt={product.name} className="aspect-square h-auto w-full" />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <ProductStatusBadge status={product.status} />
                <StockBadge status={stockLevel} />
              </div>
              <p className="mt-3 text-sm text-fg-muted">{product.description}</p>
            </Card>
            <Card title="Details">
              <InfoList
                items={[
                  { label: 'SKU', value: <span className="font-mono">{product.sku}</span>, icon: <Barcode /> },
                  { label: 'Category', value: product.categoryName, icon: <FolderTree /> },
                  { label: 'Brand', value: product.brand, icon: <Tag /> },
                  {
                    label: 'Rating',
                    value: product.reviewCount ? `${product.rating.toFixed(1)} / 5 from ${formatNumber(product.reviewCount)} reviews` : 'No reviews yet',
                    icon: <Star />,
                  },
                  { label: 'Created · Updated', value: `${formatDate(product.createdAt)} · ${formatDate(product.updatedAt)}`, icon: <CalendarDays /> },
                ]}
              />
            </Card>
          </div>

          <div className="min-w-0 space-y-6 lg:col-span-2">
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatTile
                label="Price"
                value={formatCurrency(product.price)}
                sub={product.originalPrice > product.price ? <span className="line-through">{formatCurrency(product.originalPrice)}</span> : 'No discount'}
              />
              <StatTile label="Units sold" value={allOrders.isLoading ? '…' : formatNumber(sales.units)} sub="All time, paid orders" />
              <StatTile label="Revenue" value={allOrders.isLoading ? '…' : formatCurrency(sales.revenue, { compact: true })} sub="All time" />
              <StatTile label="Orders" value={allOrders.isLoading ? '…' : formatNumber(sales.orders)} sub="Containing this product" />
            </div>

            <Card title="Inventory" description="Adjust stock manually. Cancelling an order returns its items to stock.">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="tabular text-3xl font-semibold text-fg">{product.stock}</p>
                  <p className="text-sm text-fg-muted">units in stock · low-stock threshold {product.lowStockThreshold}</p>
                </div>
                <StockBadge status={stockLevel} />
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Stock level" aria-valuenow={product.stock} aria-valuemin={0}>
                <div
                  className={cn('h-full rounded-full transition-all', stockLevel === 'In stock' ? 'bg-success' : stockLevel === 'Low stock' ? 'bg-warning' : 'bg-danger')}
                  style={{ width: `${Math.max(stockPct, product.stock > 0 ? 3 : 0)}%` }}
                />
              </div>
              {stockLevel !== 'In stock' && (
                <p className="mt-3 flex items-center gap-2 text-sm text-warning-fg">
                  <AlertTriangle className="h-4 w-4" aria-hidden />
                  {stockLevel === 'Out of stock' ? 'This product is out of stock and cannot be sold.' : 'Stock is at or below the threshold — reorder soon.'}
                </p>
              )}
            </Card>

            <Card title="Recent orders" description="Orders that include this product" bodyClassName="p-0 pt-4">
              <OrdersTable
                rows={orders.data?.data}
                loading={orders.isLoading}
                fetching={orders.isFetching}
                hideColumns={['items']}
                emptyTitle="No orders yet"
                emptyDescription="This product hasn't been ordered."
              />
              {orders.data && orders.data.total > orders.data.pageSize && (
                <Pagination page={orders.data.page} pageSize={orders.data.pageSize} total={orders.data.total} onPageChange={setPage} />
              )}
            </Card>
          </div>
        </div>
      )}

      <ProductFormModal open={editOpen} product={product} onClose={() => setEditOpen(false)} />
      <StockAdjustModal open={stockOpen} product={product ?? null} onClose={() => setStockOpen(false)} />
    </>
  );
}
