import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Modal } from '@/components/modals/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/feedback/States';
import { ConfirmDialog } from '@/components/modals/ConfirmDialog';
import { getErrorMessage } from '@/services/api/errors';
import { toast } from '@/stores/toastStore';
import { useCategories, useCategoryMutations } from '../hooks/useProducts';

export function CategoriesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, isLoading } = useCategories();
  const { create, rename, remove } = useCategoryMutations();
  const [newName, setNewName] = useState('');
  const [newError, setNewError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string; error?: string } | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(newName, {
      onSuccess: (c) => {
        toast.success('Category created', c.name);
        setNewName('');
        setNewError(null);
      },
      onError: (err) => setNewError(getErrorMessage(err)),
    });
  };

  const saveRename = () => {
    if (!editing) return;
    rename.mutate(
      { id: editing.id, name: editing.name },
      {
        onSuccess: (c) => {
          toast.success('Category renamed', c.name);
          setEditing(null);
        },
        onError: (err) => setEditing((s) => (s ? { ...s, error: getErrorMessage(err) } : s)),
      },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Manage categories" description="Categories group products in the catalog and analytics." size="md">
      <form onSubmit={add} className="mb-5 flex gap-2" noValidate>
        <div className="flex-1">
          <Input aria-label="New category name" placeholder="New category name" value={newName} onChange={(e) => setNewName(e.target.value)} invalid={!!newError} />
          {newError && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {newError}
            </p>
          )}
        </div>
        <Button type="submit" leftIcon={<Plus className="h-4 w-4" />} loading={create.isPending}>
          Add
        </Button>
      </form>

      {isLoading ? (
        <Spinner label="Loading categories" />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {data?.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-3 py-2.5">
              {editing?.id === c.id ? (
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Input
                      aria-label={`Rename ${c.name}`}
                      value={editing.name}
                      autoFocus
                      onChange={(e) => setEditing({ ...editing, name: e.target.value, error: undefined })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveRename();
                        }
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          setEditing(null);
                        }
                      }}
                      invalid={!!editing.error}
                    />
                    <Button size="icon-sm" variant="ghost" aria-label="Save name" onClick={saveRename} loading={rename.isPending}>
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Cancel rename" onClick={() => setEditing(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  {editing.error && <p className="mt-1 text-xs text-danger">{editing.error}</p>}
                </div>
              ) : (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">{c.name}</span>
                    <span className="text-xs text-fg-muted">
                      {c.productCount} product{c.productCount === 1 ? '' : 's'}
                    </span>
                  </span>
                  <Button size="icon-sm" variant="ghost" aria-label={`Rename ${c.name}`} onClick={() => setEditing({ id: c.id, name: c.name })}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Delete ${c.name}`}
                    disabled={c.productCount > 0}
                    title={c.productCount > 0 ? 'Only empty categories can be deleted' : undefined}
                    onClick={() => setDeleting({ id: c.id, name: c.name })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-fg-muted">Only empty categories can be deleted.</p>

      <ConfirmDialog
        open={!!deleting}
        title="Delete category"
        description={
          <>
            Delete <strong className="text-fg">{deleting?.name}</strong>? This cannot be undone.
          </>
        }
        confirmLabel="Delete"
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success('Category deleted'),
            onSettled: () => setDeleting(null),
          })
        }
      />
    </Modal>
  );
}
