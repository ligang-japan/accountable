import { createColumnHelper } from '@tanstack/react-table';
import { Link } from 'react-router-dom';
import { useOrganizations } from '../api/hooks';
import type { Organization } from '../api/types';
import DataTable from '../components/DataTable';
import { Money } from '../components/Tags';
import { useUi } from '../components/UiProvider';
import { LoadState } from './LoadState';

const col = createColumnHelper<Organization>();

const columns = [
  col.accessor('name', {
    header: 'Name',
    cell: (c) => (
      <Link className="row-name" to={`/organizations/${c.row.original.id}`}>
        {c.getValue()}
      </Link>
    ),
  }),
  col.accessor((r) => r.industry ?? undefined, { id: 'industry', header: 'Industry', sortUndefined: 'last' }),
  col.accessor((r) => r.website ?? undefined, { id: 'website', header: 'Website', sortUndefined: 'last' }),
  col.accessor('contact_count', { header: 'Contacts', meta: { numeric: true, search: false } }),
  col.accessor('open_deal_count', { header: 'Open deals', meta: { numeric: true, search: false } }),
  col.accessor('open_value', {
    header: 'Open value',
    cell: (c) => <Money value={c.getValue()} />,
    meta: { numeric: true, search: false },
  }),
];

export default function Organizations() {
  const query = useOrganizations();
  const ui = useUi();
  return (
    <main className="page">
      <LoadState query={query} title="Organizations">
        {(data) => (
          <DataTable
            title="Organizations"
            noun="organization"
            data={data}
            columns={columns}
            onAdd={() => ui.openForm({ kind: 'organization' })}
            onEdit={(record) => ui.openForm({ kind: 'organization', record })}
            onDelete={(r) => ui.confirmDelete({ kind: 'organizations', id: r.id, name: r.name })}
          />
        )}
      </LoadState>
    </main>
  );
}
