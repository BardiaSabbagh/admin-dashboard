import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Button } from './ui/Button';
import { Pagination } from './ui/Pagination';
import { ConfirmDialog } from './modals/ConfirmDialog';
import { DataTable, type Column, type SortState } from './tables/DataTable';
import { Badge } from './ui/Badge';
import { ProductImage } from './ui/ProductImage';
import { fireEvent } from '@testing-library/react';

describe('Button', () => {
  it('fires onClick and is disabled while loading', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(
      <Button onClick={onClick} loading>
        Save
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});

describe('Badge', () => {
  it('renders its label', () => {
    render(<Badge tone="success">Paid</Badge>);
    expect(screen.getByText('Paid')).toBeInTheDocument();
  });
});

describe('ProductImage', () => {
  it('falls back to an icon when the image fails to load', () => {
    render(<ProductImage src="/broken.png" alt="Broken product" />);
    const img = screen.getByRole('img', { name: 'Broken product' });
    fireEvent.error(img);
    expect(screen.queryByRole('img', { name: 'Broken product' })?.tagName).not.toBe('IMG');
  });
});

describe('Pagination', () => {
  it('shows the range and navigates pages', async () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    render(<Pagination page={2} pageSize={10} total={45} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />);
    expect(screen.getByText('11–20 of 45')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Rows per page' }), '20');
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });

  it('disables previous on the first page', () => {
    render(<Pagination page={1} pageSize={10} total={5} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });
});

describe('ConfirmDialog', () => {
  it('is an accessible modal that confirms and cancels', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="Delete user" description="Are you sure?" confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} />);
    const dialog = screen.getByRole('dialog', { name: 'Delete user' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});

interface Row {
  id: string;
  name: string;
  amount: number;
}

function SortableTable({ rows }: { rows: Row[] }) {
  const [sort, setSort] = useState<SortState<'name' | 'amount'>>({});
  const sorted = [...rows].sort((a, b) => {
    if (!sort.sortBy) return 0;
    const dir = sort.sortDir === 'asc' ? 1 : -1;
    return (a[sort.sortBy] > b[sort.sortBy] ? 1 : -1) * dir;
  });
  const columns: Column<Row, 'name' | 'amount'>[] = [
    { id: 'name', header: 'Name', sortKey: 'name', cell: (r) => r.name },
    { id: 'amount', header: 'Amount', sortKey: 'amount', cell: (r) => r.amount },
  ];
  return <DataTable caption="Test" columns={columns} rows={sorted} rowKey={(r) => r.id} sort={sort} onSortChange={setSort} empty={<p>Nothing here</p>} />;
}

describe('DataTable', () => {
  const rows = [
    { id: '1', name: 'Bravo', amount: 2 },
    { id: '2', name: 'Alpha', amount: 3 },
    { id: '3', name: 'Charlie', amount: 1 },
  ];

  it('cycles sort direction and updates aria-sort', async () => {
    render(<SortableTable rows={rows} />);
    const header = screen.getByRole('columnheader', { name: /Amount/ });
    expect(header).toHaveAttribute('aria-sort', 'none');
    await userEvent.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    let cells = screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0]?.textContent);
    expect(cells).toEqual(['Charlie', 'Bravo', 'Alpha']);
    await userEvent.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'descending');
    cells = screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0]?.textContent);
    expect(cells).toEqual(['Alpha', 'Bravo', 'Charlie']);
  });

  it('renders the empty state', () => {
    render(<SortableTable rows={[]} />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });
});
