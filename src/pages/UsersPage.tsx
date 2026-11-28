import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Plus, Users as UsersIcon } from 'lucide-react';
import type { User, UserRole, UserStatus } from '@/types';
import { USER_ROLES, USER_STATUSES } from '@/types';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Avatar } from '@/components/ui/Avatar';
import { RoleBadge, UserStatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { DataTable, type Column } from '@/components/tables/DataTable';
import { EmptyState, ErrorState } from '@/components/feedback/States';
import { useUrlState } from '@/hooks/useUrlState';
import { useUsers } from '@/features/users/hooks/useUsers';
import { usersService } from '@/features/users/services/usersService';
import { UserFormModal } from '@/features/users/components/UserFormModal';
import { UserActions } from '@/features/users/components/UserActions';
import type { UserSortKey } from '@/features/users/types';
import { DEFAULT_PAGE_SIZE } from '@/utils/query';
import { downloadCsv, exportFilename } from '@/utils/csv';
import { formatCurrency, formatDate } from '@/utils/format';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/services/api/errors';

export default function UsersPage() {
  const navigate = useNavigate();
  const [state, setState] = useUrlState({
    search: '',
    role: 'all',
    status: 'all',
    sortBy: '',
    sortDir: '',
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [exporting, setExporting] = useState(false);

  const params = {
    search: state.search,
    role: state.role as UserRole | 'all',
    status: state.status as UserStatus | 'all',
    sortBy: (state.sortBy || undefined) as UserSortKey | undefined,
    sortDir: (state.sortDir || undefined) as 'asc' | 'desc' | undefined,
    page: state.page,
    pageSize: state.pageSize,
  };
  const { data, isLoading, isFetching, isError, error, refetch } = useUsers(params);

  const openEdit = (user: User) => {
    setEditing(user);
    setFormOpen(true);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await usersService.list({ ...params, page: 1, pageSize: 10_000 });
      downloadCsv(exportFilename('users'), all.data, [
        { header: 'ID', value: (u) => u.id },
        { header: 'First name', value: (u) => u.firstName },
        { header: 'Last name', value: (u) => u.lastName },
        { header: 'Email', value: (u) => u.email },
        { header: 'Phone', value: (u) => u.phone },
        { header: 'Role', value: (u) => u.role },
        { header: 'Status', value: (u) => u.status },
        { header: 'Registered', value: (u) => u.registrationDate.slice(0, 10) },
        { header: 'Total orders', value: (u) => u.totalOrders },
        { header: 'Total spent', value: (u) => u.totalSpent.toFixed(2) },
      ]);
      toast.success('Export ready', `${all.data.length} users exported.`);
    } catch (e) {
      toast.error('Export failed', getErrorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const columns: Column<User, UserSortKey>[] = [
    {
      id: 'name',
      header: 'Name',
      sortKey: 'name',
      cell: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={`${u.firstName} ${u.lastName}`} src={u.avatar} />
          <div className="min-w-0">
            <Link to={`/users/${u.id}`} onClick={(e) => e.stopPropagation()} className="block truncate font-medium text-fg hover:text-primary hover:underline">
              {u.firstName} {u.lastName}
            </Link>
            <span className="block text-xs text-fg-muted">{u.id}</span>
          </div>
        </div>
      ),
    },
    { id: 'email', header: 'Email', sortKey: 'email', cell: (u) => <span className="text-fg-muted">{u.email}</span> },
    { id: 'phone', header: 'Phone', sortKey: 'phone', cell: (u) => <span className="whitespace-nowrap text-fg-muted">{u.phone}</span> },
    { id: 'role', header: 'Role', sortKey: 'role', cell: (u) => <RoleBadge role={u.role} /> },
    { id: 'status', header: 'Status', sortKey: 'status', cell: (u) => <UserStatusBadge status={u.status} /> },
    {
      id: 'registered',
      header: 'Registered',
      sortKey: 'registrationDate',
      cell: (u) => <span className="whitespace-nowrap text-fg-muted">{formatDate(u.registrationDate)}</span>,
    },
    {
      id: 'orders',
      header: 'Orders',
      sortKey: 'totalOrders',
      align: 'right',
      cell: (u) => (
        <span className="tabular">
          {u.totalOrders}
          <span className="block text-xs text-fg-muted">{formatCurrency(u.totalSpent, { compact: true })}</span>
        </span>
      ),
    },
    {
      id: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (u) => <UserActions user={u} onEdit={openEdit} />,
    },
  ];

  const hasFilters = state.search || state.role !== 'all' || state.status !== 'all';

  return (
    <>
      <PageHeader
        title="Users"
        description="Manage customers and staff accounts."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Users' }]}
        actions={
          <>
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
              Add user
            </Button>
          </>
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
          <SearchInput
            value={state.search}
            onChange={(search) => setState({ search })}
            placeholder="Search by name, email or phone…"
            className="w-full md:max-w-sm"
          />
          <div className="grid grid-cols-2 gap-3 md:ml-auto md:flex">
            <Select
              aria-label="Filter by role"
              value={state.role}
              onChange={(e) => setState({ role: e.target.value })}
              options={[{ value: 'all', label: 'All roles' }, ...USER_ROLES.map((r) => ({ value: r, label: r }))]}
              className="md:w-40"
            />
            <Select
              aria-label="Filter by status"
              value={state.status}
              onChange={(e) => setState({ status: e.target.value })}
              options={[{ value: 'all', label: 'All statuses' }, ...USER_STATUSES.map((s) => ({ value: s, label: s }))]}
              className="md:w-40"
            />
          </div>
        </div>

        {isError ? (
          <ErrorState title="Could not load users" error={error} onRetry={() => refetch()} />
        ) : (
          <>
            <DataTable
              caption="Users"
              columns={columns}
              rows={data?.data}
              rowKey={(u) => u.id}
              loading={isLoading}
              fetching={isFetching}
              sort={params}
              onSortChange={(s) => setState({ sortBy: s.sortBy ?? '', sortDir: s.sortDir ?? '' })}
              onRowClick={(u) => navigate(`/users/${u.id}`)}
              empty={
                <EmptyState
                  icon={<UsersIcon className="h-5 w-5" />}
                  title={hasFilters ? 'No users match your filters' : 'No users yet'}
                  description={hasFilters ? 'Try a different search term or clear the filters.' : 'Create the first user to get started.'}
                  action={
                    hasFilters ? (
                      <Button variant="outline" size="sm" onClick={() => setState({ search: '', role: 'all', status: 'all' })}>
                        Clear filters
                      </Button>
                    ) : undefined
                  }
                />
              }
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

      <UserFormModal open={formOpen} user={editing} onClose={() => setFormOpen(false)} />
    </>
  );
}
