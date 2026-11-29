import { createColumnHelper } from '@tanstack/react-table';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataTable from './DataTable';

interface Row {
  id: number;
  name: string;
  industry: string | null;
  value: number;
}

const col = createColumnHelper<Row>();
const columns = [
  col.accessor('name', { header: 'Name' }),
  col.accessor((r) => r.industry ?? undefined, { id: 'industry', header: 'Industry', sortUndefined: 'last' }),
  col.accessor('value', { header: 'Value', meta: { numeric: true, search: false } }),
];

const data: Row[] = [
  { id: 1, name: 'Northwind Ltd', industry: 'Retail', value: 300 },
  { id: 2, name: 'acme corp', industry: 'Logistics', value: 100 },
  { id: 3, name: 'Bluefin Capital', industry: null, value: 200 },
];

function setup(rows = data) {
  const handlers = { onAdd: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
  render(<DataTable title="Organizations" noun="organization" data={rows} columns={columns} {...handlers} />);
  return handlers;
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent);

describe('DataTable', () => {
  it('sorts by name first, case-insensitive', () => {
    setup();
    expect(names()).toEqual(['acme corp', 'Bluefin Capital', 'Northwind Ltd']);
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending');
  });

  it('searches across text columns, case-insensitive', async () => {
    setup();
    const search = screen.getByRole('searchbox', { name: 'Search organizations' });
    await userEvent.type(search, 'NORTH');
    expect(names()).toEqual(['Northwind Ltd']);
    await userEvent.clear(search);
    await userEvent.type(search, 'logist');
    expect(names()).toEqual(['acme corp']);
  });

  it('does not match number columns', async () => {
    setup();
    await userEvent.type(screen.getByRole('searchbox'), '300');
    expect(screen.queryAllByRole('row')).toHaveLength(0);
  });

  it('sorts ascending then descending with an arrow', async () => {
    setup();
    const value = screen.getByRole('button', { name: /Value/ });
    await userEvent.click(value);
    expect(screen.getByRole('columnheader', { name: /Value/ })).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getByLabelText('sorted ascending')).toBeInTheDocument();
    expect(names()).toEqual(['acme corp', 'Bluefin Capital', 'Northwind Ltd']);
    await userEvent.click(value);
    expect(screen.getByRole('columnheader', { name: /Value/ })).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByLabelText('sorted descending')).toBeInTheDocument();
    expect(names()).toEqual(['Northwind Ltd', 'Bluefin Capital', 'acme corp']);
    await userEvent.click(value);
    expect(screen.getByRole('columnheader', { name: /Value/ })).toHaveAttribute('aria-sort', 'ascending');
  });

  it('keeps empty values last when sorting', async () => {
    setup();
    const industry = screen.getByRole('button', { name: /Industry/ });
    await userEvent.click(industry);
    expect(names()).toEqual(['acme corp', 'Northwind Ltd', 'Bluefin Capital']);
    await userEvent.click(industry);
    expect(names()).toEqual(['Northwind Ltd', 'acme corp', 'Bluefin Capital']);
  });

  it('says when nothing matches and offers to clear the search', async () => {
    setup();
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('No organizations match “zzz”.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(names()).toHaveLength(3);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('says when the table is empty and offers to add', async () => {
    const { onAdd } = setup([]);
    expect(screen.getByText('No organizations here yet.')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Add organization' })[1]);
    expect(onAdd).toHaveBeenCalled();
  });

  it('has Edit and Delete on each row', async () => {
    const { onEdit, onDelete } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Northwind Ltd' }));
    expect(onEdit).toHaveBeenCalledWith(data[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Delete acme corp' }));
    expect(onDelete).toHaveBeenCalledWith(data[1]);
  });
});
