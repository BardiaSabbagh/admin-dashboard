import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Product } from '@/types';
import { Modal } from '@/components/modals/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormField } from '@/components/forms/FormField';
import { SegmentedControl } from '@/components/ui/Card';
import { StockBadge } from '@/components/ui/StatusBadge';
import { stockStatus } from '@/features/analytics/services/metrics';
import { stockAdjustmentSchema, stockDelta, type StockAdjustmentValues } from '../schemas';
import { useAdjustStock } from '../hooks/useProducts';

export function StockAdjustModal({ product, open, onClose }: { product: Product | null; open: boolean; onClose: () => void }) {
  const adjust = useAdjustStock();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<StockAdjustmentValues>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: { mode: 'add', quantity: 10, reason: '' },
  });

  useEffect(() => {
    if (open) reset({ mode: 'add', quantity: 10, reason: '' });
  }, [open, reset]);

  if (!product) return null;
  const mode = watch('mode');
  const quantity = watch('quantity');
  const delta = Number.isFinite(quantity) ? stockDelta(product.stock, { mode, quantity }) : 0;
  const resulting = product.stock + delta;

  const onSubmit = (values: StockAdjustmentValues) => {
    const d = stockDelta(product.stock, values);
    if (d === 0) return setError('quantity', { message: 'This does not change the stock level.' });
    if (product.stock + d < 0) return setError('quantity', { message: `Only ${product.stock} units in stock.` });
    adjust.mutate({ id: product.id, adjustment: { delta: d, reason: values.reason } }, { onSuccess: onClose });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!adjust.isPending}
      title="Manage stock"
      description={product.name}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={adjust.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="stock-form" loading={adjust.isPending}>
            Update stock
          </Button>
        </>
      }
    >
      <form id="stock-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-surface-muted/60 p-3 text-sm">
          <span className="text-fg-muted">Current stock</span>
          <span className="flex items-center gap-2">
            <span className="tabular font-semibold text-fg">{product.stock}</span>
            <StockBadge status={stockStatus(product)} />
          </span>
        </div>
        <SegmentedControl
          label="Adjustment type"
          size="md"
          value={mode}
          onChange={(m) => setValue('mode', m)}
          options={[
            { value: 'add', label: 'Add' },
            { value: 'remove', label: 'Remove' },
            { value: 'set', label: 'Set to' },
          ]}
        />
        <FormField label={mode === 'set' ? 'New stock level' : 'Quantity'} error={errors.quantity?.message} required>
          <Input type="number" min={0} step={1} data-autofocus {...register('quantity', { valueAsNumber: true })} />
        </FormField>
        <FormField label="Reason" error={errors.reason?.message} hint="e.g. Supplier delivery, damaged items, stock count">
          <Input {...register('reason')} />
        </FormField>
        <p className="text-sm text-fg-muted">
          Resulting stock:{' '}
          <span className={resulting < 0 ? 'font-semibold text-danger' : resulting <= product.lowStockThreshold ? 'font-semibold text-warning-fg' : 'font-semibold text-fg'}>
            {Number.isFinite(resulting) ? resulting : '—'}
          </span>{' '}
          (threshold {product.lowStockThreshold})
        </p>
      </form>
    </Modal>
  );
}
