import { useState } from 'react';
import { Ban, CheckCircle2, MoreHorizontal, Pencil, PauseCircle, ShieldCheck, Trash2 } from 'lucide-react';
import type { User, UserRole, UserStatus } from '@/types';
import { USER_ROLES } from '@/types';
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { ConfirmDialog } from '@/components/modals/ConfirmDialog';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/services/api/errors';
import { useDeleteUser, useUpdateUser } from '../hooks/useUsers';

type Pending =
  | { kind: 'status'; status: UserStatus }
  | { kind: 'role' }
  | { kind: 'delete' }
  | null;

export interface UserActionsProps {
  user: User;
  onEdit: (user: User) => void;
  onDeleted?: () => void;
  variant?: 'icon' | 'buttons';
}

/** Row/page actions: edit, activate, deactivate, suspend, change role, delete — each confirmed. */
export function UserActions({ user, onEdit, onDeleted, variant = 'icon' }: UserActionsProps) {
  const [pending, setPending] = useState<Pending>(null);
  const [role, setRole] = useState<UserRole>(user.role);
  const currentUserId = useAuthStore((s) => s.user?.id);
  const update = useUpdateUser();
  const remove = useDeleteUser();
  const isSelf = currentUserId === user.id;
  const name = `${user.firstName} ${user.lastName}`;

  const statusItems: DropdownItem[] = [
    { label: 'Activate', icon: <CheckCircle2 />, onSelect: () => setPending({ kind: 'status', status: 'Active' }), disabled: user.status === 'Active' },
    { label: 'Deactivate', icon: <PauseCircle />, onSelect: () => setPending({ kind: 'status', status: 'Inactive' }), disabled: user.status === 'Inactive' || isSelf },
    { label: 'Suspend', icon: <Ban />, onSelect: () => setPending({ kind: 'status', status: 'Suspended' }), disabled: user.status === 'Suspended' || isSelf },
  ];

  const items: DropdownItem[] = [
    { label: 'Edit', icon: <Pencil />, onSelect: () => onEdit(user) },
    ...statusItems,
    {
      label: 'Change role',
      icon: <ShieldCheck />,
      onSelect: () => {
        setRole(user.role);
        setPending({ kind: 'role' });
      },
      disabled: isSelf,
    },
    { label: 'Delete', icon: <Trash2 />, danger: true, onSelect: () => setPending({ kind: 'delete' }), disabled: isSelf },
  ];

  const applyUpdate = async (input: { status?: UserStatus; role?: UserRole }, message: string) => {
    try {
      await update.mutateAsync({ id: user.id, input });
      toast.success(message);
      setPending(null);
    } catch (error) {
      toast.error('Update failed', getErrorMessage(error));
    }
  };

  const statusCopy: Record<UserStatus, { title: string; verb: string; desc: string }> = {
    Active: { title: 'Activate user', verb: 'Activate', desc: 'They will regain full access to their account.' },
    Inactive: { title: 'Deactivate user', verb: 'Deactivate', desc: 'The account will be marked inactive. It can be reactivated at any time.' },
    Suspended: { title: 'Suspend user', verb: 'Suspend', desc: 'The account will be blocked from signing in and placing orders.' },
  };

  return (
    // Portaled dialogs still bubble through the React tree, so stop clicks reaching clickable table rows.
    <div className="contents" onClick={(e) => e.stopPropagation()}>
      {variant === 'icon' ? (
        <div>
          <Dropdown
            label={`Actions for ${name}`}
            items={items}
            trigger={(props) => (
              <Button {...props} variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            )}
          />
        </div>
      ) : (
        <>
          <Button variant="outline" leftIcon={<Pencil className="h-4 w-4" />} onClick={() => onEdit(user)}>
            Edit
          </Button>
          <Dropdown
            label="More actions"
            items={items.slice(1)}
            trigger={(props) => (
              <Button {...props} variant="outline" rightIcon={<MoreHorizontal className="h-4 w-4" />}>
                More
              </Button>
            )}
          />
        </>
      )}

      {pending?.kind === 'status' && (
        <ConfirmDialog
          open
          tone={pending.status === 'Active' ? 'primary' : 'danger'}
          title={statusCopy[pending.status].title}
          description={
            <>
              {statusCopy[pending.status].verb} <strong className="text-fg">{name}</strong>? {statusCopy[pending.status].desc}
            </>
          }
          confirmLabel={statusCopy[pending.status].verb}
          loading={update.isPending}
          onCancel={() => setPending(null)}
          onConfirm={() => applyUpdate({ status: pending.status }, `${name} is now ${pending.status.toLowerCase()}`)}
        />
      )}

      {pending?.kind === 'role' && (
        <ConfirmDialog
          open
          tone="primary"
          title="Change role"
          description={
            <>
              Select a new role for <strong className="text-fg">{name}</strong>. Note: roles are enforced by the frontend only in this demo.
            </>
          }
          confirmLabel="Update role"
          loading={update.isPending}
          onCancel={() => setPending(null)}
          onConfirm={() => (role === user.role ? setPending(null) : applyUpdate({ role }, `${name} is now ${role === 'Admin' ? 'an' : 'a'} ${role}`))}
        >
          <Select aria-label="Role" options={USER_ROLES} value={role} onChange={(e) => setRole(e.target.value as UserRole)} />
        </ConfirmDialog>
      )}

      {pending?.kind === 'delete' && (
        <ConfirmDialog
          open
          title="Delete user"
          description={
            <>
              Permanently delete <strong className="text-fg">{name}</strong>? This cannot be undone. Users with order history cannot be deleted —
              deactivate them instead.
            </>
          }
          confirmLabel="Delete user"
          loading={remove.isPending}
          onCancel={() => setPending(null)}
          onConfirm={() =>
            remove.mutate(user.id, {
              onSuccess: () => {
                setPending(null);
                onDeleted?.();
              },
              onError: () => setPending(null),
            })
          }
        />
      )}
    </div>
  );
}
