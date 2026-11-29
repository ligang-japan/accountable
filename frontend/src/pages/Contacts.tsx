import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useContacts } from '../api/hooks';
import type { Contact } from '../api/types';
import DataTable from '../components/DataTable';
import { NoneText, StatusTag } from '../components/Tags';
import { useUi } from '../components/UiProvider';
import { CONTACT_STATUSES, type ContactStatus } from '../lib/stages';
import { LoadState } from './LoadState';

const col = createColumnHelper<Contact>();

const columns = [
  col.accessor('name', {
    header: 'Name',
    cell: (c) => (
      <Link className="row-name" to={`/contacts/${c.row.original.id}`}>
        {c.getValue()}
      </Link>
    ),
  }),
  col.accessor('status', {
    header: 'Status',
    cell: (c) => <StatusTag status={c.getValue()} />,
    sortingFn: (a, b) => CONTACT_STATUSES.indexOf(a.original.status) - CONTACT_STATUSES.indexOf(b.original.status),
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
  col.accessor((r) => r.job_title ?? undefined, { id: 'job_title', header: 'Job title', sortUndefined: 'last' }),
  col.accessor((r) => r.email ?? undefined, { id: 'email', header: 'Email', sortUndefined: 'last' }),
  col.accessor((r) => r.phone ?? undefined, { id: 'phone', header: 'Phone', sortUndefined: 'last' }),
];

type Filter = 'All' | ContactStatus;

export default function Contacts() {
  const query = useContacts();
  const ui = useUi();
  const [filter, setFilter] = useState<Filter>('All');

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { All: 0, Lead: 0, Qualified: 0, Customer: 0 };
    for (const row of query.data ?? []) {
      c.All++;
      c[row.status]++;
    }
    return c;
  }, [query.data]);

  const filters = (
    <div className="segmented" role="group" aria-label="Filter by status">
      {(['All', ...CONTACT_STATUSES] as Filter[]).map((f) => (
        <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
          {f}
          <span className="count">{counts[f]}</span>
        </button>
      ))}
    </div>
  );

  return (
    <main className="page">
      <LoadState query={query} title="Contacts">
        {(data) => (
          <DataTable
            title="Contacts"
            noun="contact"
            data={filter === 'All' ? data : data.filter((c) => c.status === filter)}
            columns={columns}
            filters={filters}
            onAdd={() => ui.openForm({ kind: 'contact' })}
            onEdit={(record) => ui.openForm({ kind: 'contact', record })}
            onDelete={(r) => ui.confirmDelete({ kind: 'contacts', id: r.id, name: r.name })}
          />
        )}
      </LoadState>
    </main>
  );
}
