import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type FilterFn,
  type SortingFn,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** Right-aligned mono figures. */
    numeric?: boolean;
    /** Text columns are searched; numbers are not. */
    search?: boolean;
  }
}

/** Case-insensitive match on any text column (R5.1). */
const matchText: FilterFn<unknown> = (row, columnId, filter: string) => {
  const value = row.getValue(columnId);
  return value != null && String(value).toLowerCase().includes(filter.trim().toLowerCase());
};

/** Numbers by size; text case-insensitive, with numbers inside text in order. */
const naturalSort: SortingFn<unknown> = (a, b, columnId) => {
  const x = a.getValue(columnId);
  const y = b.getValue(columnId);
  if (typeof x === 'number' && typeof y === 'number') return x - y;
  return String(x ?? '').localeCompare(String(y ?? ''), 'en', { sensitivity: 'base', numeric: true });
};

/**
 * Every table: a search box, sortable headings with an arrow, Add, and Edit and
 * Delete on each row (R5.1–R5.3, R5.7). All rows are loaded at once (R5.8).
 */
export default function DataTable<T extends { id: number; name: string }>({
  title,
  noun,
  data,
  columns,
  onAdd,
  onEdit,
  onDelete,
  filters,
  initialSort = [{ id: 'name', desc: false }],
}: {
  title: string;
  /** Singular, lower case: "organization". */
  noun: string;
  data: T[];
  columns: ColumnDef<T, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  onAdd: () => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  filters?: ReactNode;
  initialSort?: SortingState;
}) {
  const [sorting, setSorting] = useState<SortingState>(initialSort);
  const [search, setSearch] = useState('');

  // TanStack Table can't be memoized by the React Compiler; it skips this component, as intended.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    globalFilterFn: matchText as FilterFn<T>,
    getColumnCanGlobalFilter: (column) => column.columnDef.meta?.search !== false,
    defaultColumn: { sortingFn: naturalSort as SortingFn<T> },
    enableSortingRemoval: false,
    sortDescFirst: false,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const plural = `${noun}s`;

  return (
    <>
      <div className="title-row">
        <h1>{title}</h1>
        {filters}
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search {plural}</span>
          <input
            type="search"
            placeholder={`Search ${plural}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <button type="button" className="btn primary" onClick={onAdd}>
          <Plus size={16} aria-hidden="true" />
          Add {noun}
        </button>
      </div>
      <div className="panel table-wrap">
        {rows.length === 0 ? (
          <div className="empty">
            {search ? (
              <>
                <p>
                  No {plural} match “{search}”.
                </p>
                <button type="button" className="btn" onClick={() => setSearch('')}>
                  Clear search
                </button>
              </>
            ) : (
              <>
                <p>No {plural} here yet.</p>
                <button type="button" className="btn primary" onClick={onAdd}>
                  <Plus size={16} aria-hidden="true" />
                  Add {noun}
                </button>
              </>
            )}
          </div>
        ) : (
          <table className="data">
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    const numeric = header.column.columnDef.meta?.numeric;
                    return (
                      <th
                        key={header.id}
                        className={numeric ? 'num' : undefined}
                        aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                      >
                        {header.column.getCanSort() ? (
                          <button type="button" onClick={header.column.getToggleSortingHandler()}>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sorted === 'asc' ? (
                              <ArrowUp size={13} aria-label="sorted ascending" />
                            ) : sorted === 'desc' ? (
                              <ArrowDown size={13} aria-label="sorted descending" />
                            ) : (
                              <ArrowUpDown size={13} aria-hidden="true" style={{ opacity: 0.35 }} />
                            )}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cell.column.columnDef.meta?.numeric ? 'num' : undefined}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                  <td className="actions">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Edit ${row.original.name}`}
                      onClick={() => onEdit(row.original)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Delete ${row.original.name}`}
                      onClick={() => onDelete(row.original)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
