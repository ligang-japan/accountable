import { ArrowRight, CalendarClock, Check, FileText, Mail, Pencil, Phone, Trash2, Undo2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMarkDone } from '../api/hooks';
import type { Activity } from '../api/types';
import { followUpLabel, followUpState, formatWhen } from '../lib/dates';
import { useToast } from './Toast';
import { useUi } from './UiProvider';

const ICONS = { Note: FileText, Call: Phone, Email: Mail, stage_change: ArrowRight };
const TYPE_LABEL = { Note: 'Note', Call: 'Call', Email: 'Email', stage_change: 'Stage change' };

/** The record whose page shows the timeline; entries linked elsewhere say so (R6.5). */
export interface TimelineOwner {
  kind: 'organization' | 'contact' | 'deal';
  id: number;
}

export function LinkedTo({ entry, owner }: { entry: Activity; owner?: TimelineOwner }) {
  if (entry.deal_id && !(owner?.kind === 'deal' && owner.id === entry.deal_id)) {
    return (
      <Link className="link" to={`/deals/${entry.deal_id}`}>
        {entry.deal_name}
      </Link>
    );
  }
  if (entry.contact_id && !(owner?.kind === 'contact' && owner.id === entry.contact_id)) {
    return (
      <Link className="link" to={`/contacts/${entry.contact_id}`}>
        {entry.contact_name}
        {entry.organization_name && owner?.kind !== 'organization' ? `, ${entry.organization_name}` : ''}
      </Link>
    );
  }
  return null;
}

export function TimelineEntry({ entry, owner, now }: { entry: Activity; owner?: TimelineOwner; now?: Date }) {
  const ui = useUi();
  const toast = useToast();
  const markDone = useMarkDone();
  const Icon = ICONS[entry.type];
  const isStage = entry.type === 'stage_change';
  const state = entry.follow_up_date ? followUpState(entry.follow_up_date, entry.done, now) : null;

  return (
    <li className="tl-entry" data-testid="timeline-entry">
      <span className={`tl-icon${isStage ? ' stage' : ''}`} title={TYPE_LABEL[entry.type]}>
        <Icon size={14} aria-label={TYPE_LABEL[entry.type]} />
      </span>
      <div>
        <div className="tl-desc">{entry.description}</div>
        <div className="tl-meta">
          <span className="when">{formatWhen(entry.occurred_at, now)}</span>
          <LinkedTo entry={entry} owner={owner} />
          {entry.follow_up_date && state && (
            <span className={`fu-chip ${state}`}>
              <CalendarClock size={11} aria-hidden="true" />
              {followUpLabel(entry.follow_up_date, entry.done, now)}
            </span>
          )}
        </div>
      </div>
      {!isStage && (
        <div className="tl-actions">
          {entry.follow_up_date && (
            <button
              type="button"
              className="icon-btn"
              aria-label={entry.done ? `Mark not done: ${entry.description}` : `Mark done: ${entry.description}`}
              title={entry.done ? 'Mark not done' : 'Mark done'}
              disabled={markDone.isPending}
              onClick={async () => {
                try {
                  await markDone.mutateAsync({ id: entry.id, done: !entry.done });
                  toast(entry.done ? 'Follow-up reopened.' : 'Follow-up done.');
                } catch (e) {
                  toast(e instanceof Error ? e.message : 'That didn\'t save. Try again.', 'error');
                }
              }}
            >
              {entry.done ? <Undo2 size={15} /> : <Check size={15} />}
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label={`Edit activity: ${entry.description}`}
            title="Edit"
            onClick={() => ui.openForm({ kind: 'activity', record: entry })}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-btn danger"
            aria-label={`Delete activity: ${entry.description}`}
            title="Delete"
            onClick={() => ui.confirmDelete({ kind: 'activities', id: entry.id, name: entry.description })}
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </li>
  );
}

/** A record's timeline, newest first, as the API returns it. */
export default function Timeline({ entries, owner, now }: { entries: Activity[]; owner?: TimelineOwner; now?: Date }) {
  if (!entries.length) {
    return (
      <div className="empty" style={{ padding: '28px 0' }}>
        <p>Nothing has happened here yet.</p>
      </div>
    );
  }
  return (
    <ul className="timeline" aria-label="Timeline">
      {entries.map((e) => (
        <TimelineEntry key={e.id} entry={e} owner={owner} now={now} />
      ))}
    </ul>
  );
}
