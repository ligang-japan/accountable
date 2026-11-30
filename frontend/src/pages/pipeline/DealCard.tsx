import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useNavigate } from 'react-router-dom';
import type { Deal } from '../../api/types';
import ProbabilityRing from '../../components/ProbabilityRing';
import { formatShortDate } from '../../lib/dates';
import { formatMoney, formatShortMoney } from '../../lib/money';
import { STAGE_COLOR } from '../../lib/stages';

/**
 * On a card the organization shows underneath, so "Northwind – Fleet rollout"
 * at Northwind Ltd reads as "Fleet rollout".
 */
export function cardTitle(deal: Deal): string {
  const org = deal.organization_name;
  const m = deal.name.match(/^(.+?)\s+[–-]\s+(.+)$/);
  if (org && m && org.toLowerCase().startsWith(m[1].toLowerCase())) return m[2];
  return deal.name;
}

/** The card's face, shared by the board and the drag overlay. */
export function CardFace({ deal, compact }: { deal: Deal; compact?: boolean }) {
  if (compact) {
    return (
      <>
        <div className="crow-main">
          <div className="cname">{cardTitle(deal)}</div>
          <div className="corg">{deal.organization_name ?? 'No organization'}</div>
        </div>
        <div className="crow-side">
          <div className="num cval">{formatShortMoney(deal.value)}</div>
          <div className="num cdate">{formatShortDate(deal.close_date)}</div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="card-top">
        <div style={{ minWidth: 0 }}>
          <div className="cname">{cardTitle(deal)}</div>
          <div className="corg">{deal.organization_name ?? 'No organization'}</div>
        </div>
        <ProbabilityRing value={deal.probability} color={STAGE_COLOR[deal.stage].fill} />
      </div>
      <div className="card-bottom">
        <span className="num cval">{formatMoney(deal.value)}</span>
        <span className="cdate-wrap">
          {deal.is_late && <span className="tag late">Late</span>}
          <span className="num cdate">{deal.close_date ? formatShortDate(deal.close_date) : 'No date'}</span>
        </span>
      </div>
    </>
  );
}

/** Set when a drag ends, so the pointer-up that ends a drag doesn't also open the deal. */
export const dragState = { endedAt: 0 };

/** A draggable deal card. Click (or Enter) opens the deal; Space picks it up (R7.6, R7.7). */
export default function DealCard({ deal, compact }: { deal: Deal; compact?: boolean }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { stage: deal.stage },
  });
  const open = () => {
    if (Date.now() - dragState.endedAt > 250) navigate(`/deals/${deal.id}`);
  };
  return (
    <div
      ref={setNodeRef}
      className={`${compact ? 'crow' : 'dcard'}${deal.is_late ? ' late' : ''}${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-testid="deal-card"
      data-deal-id={deal.id}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-roledescription="deal card"
      aria-label={`${deal.name}, ${deal.organization_name ?? 'No organization'}, ${formatMoney(deal.value)}, ${deal.probability}%${deal.is_late ? ', late' : ''}. Press Space to move, Enter to open.`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !isDragging) open();
        listeners?.onKeyDown?.(e);
      }}
    >
      <CardFace deal={deal} compact={compact} />
    </div>
  );
}
