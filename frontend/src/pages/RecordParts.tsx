import type { UseQueryResult } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useTimeline, type TimelineKind } from '../api/hooks';
import Timeline, { type TimelineOwner } from '../components/Timeline';

export function RecordHeader({
  crumb,
  crumbTo,
  title,
  meta,
  onEdit,
  onDelete,
  noun,
}: {
  crumb: string;
  crumbTo: string;
  title: string;
  meta?: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  noun: string;
}) {
  return (
    <div className="record-head">
      <div className="titles">
        <div className="crumb">
          <Link to={crumbTo}>{crumb}</Link>
        </div>
        <h1>{title}</h1>
        {meta && <div className="meta">{meta}</div>}
      </div>
      <button type="button" className="btn" onClick={onEdit}>
        <Pencil size={15} aria-hidden="true" />
        Edit {noun}
      </button>
      <button type="button" className="btn danger" onClick={onDelete}>
        <Trash2 size={15} aria-hidden="true" />
        Delete {noun}
      </button>
    </div>
  );
}

export function TimelinePanel({
  kind,
  owner,
  onLog,
}: {
  kind: TimelineKind;
  owner: TimelineOwner;
  onLog?: () => void;
}) {
  const query = useTimeline(kind, owner.id);
  return (
    <section className="panel card" aria-labelledby="timeline-title">
      <div className="card-head">
        <div>
          <h2 id="timeline-title">Timeline</h2>
          <div className="sub">
            {kind === 'organizations'
              ? 'Activities and stage changes across its contacts and deals, newest first'
              : kind === 'contacts'
                ? 'Activities on this contact and on deals where they are the main contact, newest first'
                : 'Activities and stage changes, newest first'}
          </div>
        </div>
        {onLog && (
          <button type="button" className="btn primary" onClick={onLog}>
            <Plus size={16} aria-hidden="true" />
            Log activity
          </button>
        )}
      </div>
      {query.data ? <Timeline entries={query.data} owner={owner} /> : <div className="loading">Loading…</div>}
    </section>
  );
}

export function RecordState<T>({
  query,
  noun,
  listTo,
  children,
}: {
  query: UseQueryResult<T>;
  noun: string;
  listTo: string;
  children: (data: T) => ReactNode;
}) {
  // A 404 wins over cached data, so a record deleted earlier never shows its old copy.
  const missing = query.error instanceof ApiError && query.error.status === 404;
  if (query.data !== undefined && !missing) return <>{children(query.data)}</>;
  return (
    <main className="page">
      <div className="panel loading">
        {query.isError ? (
          <>
            <p>{missing ? `This ${noun} doesn't exist. It may have been deleted.` : 'Could not load this page.'}</p>
            <Link className="btn" to={listTo}>
              Back to the list
            </Link>
          </>
        ) : (
          'Loading…'
        )}
      </div>
    </main>
  );
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
