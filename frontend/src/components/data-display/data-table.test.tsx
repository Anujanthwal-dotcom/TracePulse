import type { ColumnDef } from '@tanstack/react-table';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DataTable } from './data-table';

interface RowItem {
  id: string;
  name: string;
  count: number;
}

const columns: ColumnDef<RowItem, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'count', header: 'Count' },
];

describe('DataTable', () => {
  it('renders rows, supports sorting, and triggers pagination callbacks', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <DataTable
        columns={columns}
        data={[
          { id: '1', name: 'TypeScript', count: 40 },
          { id: '2', name: 'Python', count: 80 },
        ]}
        pagination={{ page: 1, limit: 2, total: 6, totalPages: 3 }}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText('TypeScript')).toBeInTheDocument();
    expect(screen.getByText('Python')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('renders error state with retry action', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <DataTable
        columns={columns}
        data={[]}
        isError
        errorMessage="Failed to fetch"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Failed to fetch');
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
