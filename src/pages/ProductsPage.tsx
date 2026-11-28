import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, FolderTree, LayoutGrid, List, Package, Plus, Star, X } from 'lucide-react';
import type { Product, ProductStatus, StockStatus } from '@/types';
import { PRODUCT_STATUSES, STOCK_STATUSES } from '@/types';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { SegmentedControl } from '@/components/ui/Card';
import { ProductImage } from '@/components/ui/ProductImage';
import { ProductStatusBadge, StockBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { EmptyState, ErrorState, Skeleton } from '@/components/feedback/States';
import { useUrlState } from '@/hooks/useUrlState';
import { useBrands, useCategories, useProducts } from '@/features/products/hooks/useProducts';
import { productsService } from '@/features/products/services/productsService';
import { ProductFormModal } from '@/features/products/components/ProductFormModal';
import { StockAdjustModal } from '@/features/products/components/StockAdjustModal';
import { CategoriesModal } from '@/features/products/components/CategoriesModal';
import { ProductActions } from '@/features/products/components/ProductActions';
import type { ProductListParams, ProductSortKey } from '@/features/products/types';
import { stockStatus } from '@/features/analytics/services/metrics';
import { downloadCsv, exportFilename } from '@/utils/csv';
import { formatCurrency } from '@/utils/format';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/services/api/errors';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'price:asc', label: 'Price: low to high' },
  { value: 'price:desc', label: 'Price: high to low' },
  { value: 'stock:asc', label: 'Stock: low to high' },
  { value: 'stock:desc', label: 'Stock: high to low' },
  { value: 'name:asc', label: 'Name: A–Z' },
];

export default function ProductsPage() {
  const navigate = useNavigate();
  const [state, setState] = useUrlState({
    view: 'table',
    search: '',
    categoryId: 'all',
    brand: 'all',
    status: 'all',
    stockStatus: 'all',
    sortBy: '',
    sortDir: '',
    page: 1,
    pageSize: 12,
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();

  const params: ProductListParams = {
    search: state.search,
    categoryId: state.categoryId,
    brand: state.brand,
    status: state.status as ProductStatus | 'all',
    stockStatus: state.stockStatus as StockStatus | 'all',
    sortBy: (state.sortBy || undefined) as ProductSortKey | undefined,
    sortDir: (state.sortDir || undefined) as 'asc' | 'desc' | undefined,
    page: state.page,
    pageSize: state.pageSize,
  };
  const { data, isLoading, isFetching, isError, error, refetch } = useProducts(params);
  const hasFilters = state.search || state.categoryId !== 'all' || state.brand !== 'all' || state.status !== 'all' || state.stockStatus !== 'all';

  const onEdit = (p: Product) => {
    setEditing(p);
    setFormOpen(true);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await productsService.list({ ...params, page: 1, pageSize: 10_000 });
      downloadCsv(exportFilename('products'), all.data, [
        { header: 'ID', value: (p) => p.id },
        { header: 'Name', value: (p) => p.name },
        { header: 'SKU', value: (p) => p.sku },
        { header: 'Category', value: (p) => p.categoryName },
        { header: 'Brand', value: (p) => p.brand },
        { header: 'Price', value: (p) => p.price.toFixed(2) },
        { header: 'Original price', value: (p) => p.originalPrice.toFixed(2) },
        { header: 'Stock', value: (p) => p.stock },
        { header: 'Low stock threshold', value: (p) => p.lowStockThreshold },
        { header: 'Stock status', value: (p) => stockStatus(p) },
        { header: 'Status', value: (p) => p.status },
      ]);
      toast.success('Export ready', `${all.data.length} products exported.`);
    } catch (e) {
      toast.error('Export failed', getErrorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const columns: Column<Product, ProductSortKey>[] = [
    {
      id: 'name',
      header: 'Product',
      sortKey: 'name',
      cell: (p) => (
        <div className="flex items-center gap-3">
          <ProductImage src={p.image} alt={p.name} className="h-11 w-11" />
          <Link to={`/products/${p.id}`} onClick={(e) => e.stopPropagation()} className="max-w-[240px] truncate font-medium text-fg hover:text-primary hover:underline">
            {p.name}
          </Link>
        </div>
      ),
    },
    { id: 'sku', header: 'SKU', sortKey: 'sku', cell: (p) => <span className="whitespace-nowrap font-mono text-xs text-fg-muted">{p.sku}</span> },
    { id: 'category', header: 'Category', sortKey: 'categoryName', cell: (p) => <span className="whitespace-nowrap text-fg-muted">{p.categoryName}</span> },
    { id: 'brand', header: 'Brand', sortKey: 'brand', cell: (p) => <span className="text-fg-muted">{p.brand}</span> },
    {
      id: 'price',
      header: 'Price',
      sortKey: 'price',
      align: 'right',
      cell: (p) => (
        <span className="tabular whitespace-nowrap">
          <span className="font-medium">{formatCurrency(p.price)}</span>
          {p.originalPrice > p.price && <span className="block text-xs text-fg-muted line-through">{formatCurrency(p.originalPrice)}</span>}
        </span>
      ),
    },
    {
      id: 'stock',
      header: 'Stock',
      sortKey: 'stock',
      cell: (p) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="tabular w-8 text-right font-medium">{p.stock}</span>
          <StockBadge status={stockStatus(p)} />
        </div>
      ),
    },
    { id: 'status', header: 'Status', sortKey: 'status', cell: (p) => <ProductStatusBadge status={p.status} /> },
    {
      id: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (p) => <ProductActions product={p} onEdit={onEdit} onStock={setStockProduct} />,
    },
  ];

  const empty = (
    <EmptyState
      icon={<Package className="h-5 w-5" />}
      title={hasFilters ? 'No products match your filters' : 'No products yet'}
      description={hasFilters ? 'Try a different search or clear the filters.' : 'Add your first product to the catalog.'}
      action={
        hasFilters ? (
          <Button variant="outline" size="sm" onClick={() => setState({ search: '', categoryId: 'all', brand: 'all', status: 'all', stockStatus: 'all' })}>
            Clear filters
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <>
      <PageHeader
        title="Products"
        description="Manage your catalog, pricing and inventory."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Products' }]}
        actions={
          <>
            <Button variant="outline" leftIcon={<FolderTree className="h-4 w-4" />} onClick={() => setCategoriesOpen(true)}>
              Categories
            </Button>
            <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={exportCsv} loading={exporting}>
              Export
            </Button>
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              Add product
            </Button>
          </>
        }
      />

      <div className="card">
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput value={state.search} onChange={(search) => setState({ search })} placeholder="Search by name or SKU…" className="w-full sm:max-w-sm" />
            <div className="flex items-center gap-3 sm:ml-auto">
              <Select
                aria-label="Sort products"
                value={state.sortBy ? `${state.sortBy}:${state.sortDir || 'asc'}` : 'createdAt:desc'}
                onChange={(e) => {
                  const [sortBy, sortDir] = e.target.value.split(':');
                  setState({ sortBy, sortDir });
                }}
                options={SORT_OPTIONS}
                className="sm:w-48"
              />
              <SegmentedControl
                label="View mode"
                size="md"
                value={state.view as 'table' | 'grid'}
                onChange={(view) => setState({ view }, { resetPage: false })}
                options={[
                  { value: 'table', label: '', icon: <List className="h-4 w-4" aria-label="Table view" /> },
                  { value: 'grid', label: '', icon: <LayoutGrid className="h-4 w-4" aria-label="Grid view" /> },
                ]}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Select
              aria-label="Filter by category"
              value={state.categoryId}
              onChange={(e) => setState({ categoryId: e.target.value })}
              options={[{ value: 'all', label: 'All categories' }, ...(categories ?? []).map((c) => ({ value: c.id, label: c.name }))]}
            />
            <Select
              aria-label="Filter by brand"
              value={state.brand}
              onChange={(e) => setState({ brand: e.target.value })}
              options={[{ value: 'all', label: 'All brands' }, ...(brands ?? []).map((b) => ({ value: b, label: b }))]}
            />
            <Select
              aria-label="Filter by product status"
              value={state.status}
              onChange={(e) => setState({ status: e.target.value })}
              options={[{ value: 'all', label: 'All statuses' }, ...PRODUCT_STATUSES.map((s) => ({ value: s, label: s }))]}
            />
            <Select
              aria-label="Filter by stock status"
              value={state.stockStatus}
              onChange={(e) => setState({ stockStatus: e.target.value })}
              options={[{ value: 'all', label: 'All stock levels' }, ...STOCK_STATUSES.map((s) => ({ value: s, label: s }))]}
            />
            {hasFilters && (
              <Button variant="ghost" leftIcon={<X className="h-4 w-4" />} onClick={() => setState({ search: '', categoryId: 'all', brand: 'all', status: 'all', stockStatus: 'all' })}>
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {isError ? (
          <ErrorState title="Could not load products" error={error} onRetry={() => refetch()} />
        ) : state.view === 'grid' ? (
          <div className="p-4">
            {isLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-72" />
                ))}
              </div>
            ) : data?.data.length === 0 ? (
              empty
            ) : (
              <ul className={`grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}>
                {data?.data.map((p) => (
                  <li key={p.id} className="group relative flex flex-col overflow-hidden rounded-card border border-border bg-surface transition-shadow hover:shadow-pop">
                    <div className="relative aspect-[4/3] bg-surface-muted">
                      <ProductImage src={p.image} alt={p.name} className="h-full w-full rounded-none border-0" />
                      <div className="absolute left-3 top-3">
                        <ProductStatusBadge status={p.status} />
                      </div>
                      <div className="absolute right-2 top-2 rounded-lg bg-surface/90">
                        <ProductActions product={p} onEdit={onEdit} onStock={setStockProduct} />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-xs text-fg-muted">
                        {p.categoryName} · {p.brand}
                      </p>
                      <Link to={`/products/${p.id}`} className="mt-1 line-clamp-2 font-medium text-fg hover:text-primary hover:underline">
                        {p.name}
                      </Link>
                      <p className="mt-1 font-mono text-xs text-fg-muted">{p.sku}</p>
                      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                        <div>
                          <p className="tabular text-base font-semibold text-fg">{formatCurrency(p.price)}</p>
                          <p className="flex items-center gap-1 text-xs text-fg-muted">
                            <Star className="h-3 w-3 fill-warning text-warning" aria-hidden /> {p.rating.toFixed(1)} ({p.reviewCount})
                          </p>
                        </div>
                        <div className="text-right">
                          <StockBadge status={stockStatus(p)} />
                          <p className="tabular mt-1 text-xs text-fg-muted">{p.stock} in stock</p>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <DataTable
            caption="Products"
            columns={columns}
            rows={data?.data}
            rowKey={(p) => p.id}
            loading={isLoading}
            fetching={isFetching}
            sort={params}
            onSortChange={(s) => setState({ sortBy: s.sortBy ?? '', sortDir: s.sortDir ?? '' })}
            onRowClick={(p) => navigate(`/products/${p.id}`)}
            empty={empty}
          />
        )}
        {!isError && data && data.total > 0 && (
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPageChange={(page) => setState({ page })}
            onPageSizeChange={(pageSize) => setState({ pageSize })}
            pageSizeOptions={[12, 24, 48]}
          />
        )}
      </div>

      <ProductFormModal open={formOpen} product={editing} onClose={() => setFormOpen(false)} />
      <StockAdjustModal open={!!stockProduct} product={stockProduct} onClose={() => setStockProduct(null)} />
      <CategoriesModal open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
    </>
  );
}
