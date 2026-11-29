import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Deal } from '../../api/types';
import type { ColumnTotals } from '../../lib/boardTotals';
import { formatMoney } from '../../lib/money';
import type { Stage } from '../../lib/stages';
import { columnId, ColumnHeader } from './Column';
import DealCard from './DealCard';

export const COLLAPSED_ROWS = 5;

/** Won and Lost: narrower, a drop area, and the 5 most recent as compact rows (R7.1a). */
export default function ClosedColumn({
  stage,
  deals,
  totals,
  expanded,
  onToggle,
  onAdd,
}: {
  stage: Stage;
  deals: Deal[];
  totals: ColumnTotals;
  expanded: boolean;
  onToggle: () => void;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(stage), data: { stage } });
  const shown = expanded ? deals : deals.slice(0, COLLAPSED_ROWS);
  return (
    <section className="column closed" aria-label={stage} data-stage={stage}>
      <ColumnHeader stage={stage} totals={totals} onAdd={onAdd} />
      <div className="col-figures">
        <div className="num col-value" data-testid="column-value">
          {formatMoney(totals.value)}
        </div>
        <div className="col-expected">total value</div>
      </div>
      <SortableContext id={stage} items={shown.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={`col-cards compact${isOver ? ' over' : ''}`}>
          <div className={`drop-area${isOver ? ' over' : ''}`}>Drop a deal here to mark it {stage.toLowerCase()}</div>
          {shown.map((d) => (
            <DealCard key={d.id} deal={d} compact />
          ))}
        </div>
      </SortableContext>
      {deals.length > COLLAPSED_ROWS && (
        <button type="button" className="link-btn show-all" onClick={onToggle}>
          {expanded ? 'Show fewer' : `Show all ${deals.length}`}
        </button>
      )}
    </section>
  );
}
