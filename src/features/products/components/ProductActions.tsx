import { useState } from 'react';
import { Archive, Boxes, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import type { Product } from '@/types';
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/modals/ConfirmDialog';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/services/api/errors';
import { useDeleteProduct, useUpdateProduct } from '../hooks/useProducts';

export interface ProductActionsProps {
  product: Product;
  onEdit: (p: Product) => void;
  onStock: (p: Product) => void;
  onDeleted?: () => void;
  variant?: 'icon' | 'buttons';
}

export function ProductActions({ product, onEdit, onStock, onDeleted, variant = 'icon' }: ProductActionsProps) {
  const [confirm, setConfirm] = useState<'delete' | 'archive' | null>(null);
  const remove = useDeleteProduct();
  const update = useUpdateProduct();

  const items: DropdownItem[] = [
    { label: 'Edit', icon: <Pencil />, onSelect: () => onEdit(product) },
    { label: 'Manage stock', icon: <Boxes />, onSelect: () => onStock(product) },
    { label: 'Archive', icon: <Archive />, onSelect: () => setConfirm('archive'), disabled: product.status === 'Archived' },
    { label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => setConfirm('delete') },
  ];

  return (
    <div className="contents" onClick={(e) => e.stopPropagation()}>
      {variant === 'icon' ? (
        <Dropdown
          label={`Actions for ${product.name}`}
          items={items}
          trigger={(props) => (
            <Button {...props} variant="ghost" size="icon-sm" aria-label={`Actions for ${product.name}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          )}
        />
      ) : (
        <>
          <Button variant="outline" leftIcon={<Boxes className="h-4 w-4" />} onClick={() => onStock(product)}>
            Manage stock
          </Button>
          <Button variant="outline" leftIcon={<Pencil className="h-4 w-4" />} onClick={() => onEdit(product)}>
            Edit
          </Button>
          <Dropdown
            label="More actions"
            items={items.slice(2)}
            trigger={(props) => (
              <Button {...props} variant="outline" size="icon" aria-label="More actions">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            )}
          />
        </>
      )}

      <ConfirmDialog
        open={confirm === 'archive'}
        tone="primary"
        title="Archive product"
        description={
          <>
            Archive <strong className="text-fg">{product.name}</strong>? It will be hidden from low-stock alerts and the storefront, but kept for
            order history.
          </>
        }
        confirmLabel="Archive"
        loading={update.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() =>
          update.mutate(
            { id: product.id, input: { status: 'Archived' } },
            {
              onSuccess: () => toast.success('Product archived', product.name),
              onError: (e) => toast.error('Could not archive product', getErrorMessage(e)),
              onSettled: () => setConfirm(null),
            },
          )
        }
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete product"
        description={
          <>
            Permanently delete <strong className="text-fg">{product.name}</strong>? This cannot be undone. Products that appear in orders cannot
            be deleted — archive them instead.
          </>
        }
        confirmLabel="Delete product"
        loading={remove.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() =>
          remove.mutate(product.id, {
            onSuccess: () => onDeleted?.(),
            onSettled: () => setConfirm(null),
          })
        }
      />
    </div>
  );
}
