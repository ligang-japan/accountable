import { createColumnHelper } from '@tanstack/react-table';
import { Link } from 'react-router-dom';
import { useDeals } from '../api/hooks';
import type { Deal } from '../api/types';
import DataTable from '../components/DataTable';
import { LateTag, Money, NoneText, StageTag } from '../components/Tags';
import { useUi } from '../components/UiProvider';
import { formatDate } from '../lib/dates';
import { STAGES } from '../lib/stages';
import { LoadState } from './LoadState';

const col = createColumnHelper<Deal>();

export const dealColumns = [
  col.accessor('name', {
    header: 'Name',
    cell: (c) => (
      <Link className="row-name" to={`/deals/${c.row.original.id}`}>
        {c.getValue()}
      </Link>
    ),
  }),
  col.accessor((r) => r.organization_name ?? undefined, {
    id: 'organization',
    header: 'Organization',
    sortUndefined: 'last',
    cell: (c) =>
      c.row.original.organization_id ? (
        <Link className="link" to={`/organizations/${c.row.original.organization_id}`}>
          {c.getValue()}
        </Link>
      ) : (
        <NoneText>No organization</NoneText>
      ),
  }),
  col.accessor((r) => r.contact_name ?? undefined, {
    id: 'contact',
    header: 'Main contact',
    sortUndefined: 'last',
    cell: (c) =>
      c.row.original.contact_id ? (
        <Link className="link" to={`/contacts/${c.row.original.contact_id}`}>
          {c.getValue()}
        </Link>
      ) : (
        <NoneText>No contact</NoneText>
      ),
  }),
  col.accessor('stage', {
    header: 'Stage',
    cell: (c) => <StageTag stage={c.getValue()} />,
    sortingFn: (a, b) => STAGES.indexOf(a.original.stage) - STAGES.indexOf(b.original.stage),
  }),
  col.accessor('value', {
    header: 'Value (USD)',
    cell: (c) => <Money value={c.getValue()} />,
    meta: { numeric: true, search: false },
  }),
  col.accessor('probability', {
    header: 'Probability',
    cell: (c) => `${c.getValue()}%`,
    meta: { numeric: true, search: false },
  }),
  col.accessor('expected_revenue', {
    header: 'Expected revenue',
    cell: (c) => <Money value={c.getValue()} />,
    meta: { numeric: true, search: false },
  }),
  col.accessor((r) => r.close_date ?? undefined, {
    id: 'close_date',
    header: 'Close date',
    sortUndefined: 'last',
    meta: { numeric: true, search: false },
    cell: (c) => (
      <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
        {c.row.original.is_late && <LateTag />}
        <span style={c.row.original.is_late ? { color: 'var(--raspberry-text)' } : undefined}>
          {c.getValue() ? formatDate(c.getValue()) : <NoneText>None</NoneText>}
        </span>
      </span>
    ),
  }),
];

export default function Deals() {
  const query = useDeals();
  const ui = useUi();
  return (
    <main className="page">
      <LoadState query={query} title="Deals">
        {(data) => (
          <DataTable
            title="Deals"
            noun="deal"
            data={data}
            columns={dealColumns}
            onAdd={() => ui.openForm({ kind: 'deal' })}
            onEdit={(record) => ui.openForm({ kind: 'deal', record })}
            onDelete={(r) => ui.confirmDelete({ kind: 'deals', id: r.id, name: r.name })}
          />
        )}
      </LoadState>
    </main>
  );
}
