import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Deal } from '../../api/types';
import type { ColumnTotals } from '../../lib/boardTotals';
import { formatMoney } from '../../lib/money';
import { STAGE_COLOR, type Stage } from '../../lib/stages';
import DealCard from './DealCard';

export const columnId = (stage: Stage) => `column-${stage}`;

export function ColumnHeader({ stage, totals, onAdd }: { stage: Stage; totals: ColumnTotals; onAdd: () => void }) {
  return (
    <div className="col-title">
      <i className="dot" style={{ background: STAGE_COLOR[stage].fill }} aria-hidden="true" />
      <h2>{stage}</h2>
      <span className="col-count num" data-testid="column-count">
        {totals.count}
      </span>
      <button type="button" className="col-add" aria-label="Add deal" title={`Add a deal in ${stage}`} onClick={onAdd}>
        <Plus size={16} />
      </button>
    </div>
  );
}

/** An open stage column (R7.1, R7.4). */
export default function Column({
  stage,
  deals,
  totals,
  onAdd,
}: {
  stage: Stage;
  deals: Deal[];
  totals: ColumnTotals;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(stage), data: { stage } });
  const share = totals.value ? Math.min(100, (totals.expected / totals.value) * 100) : 0;
  const c = STAGE_COLOR[stage];
  return (
    <section className="column panel" aria-label={stage} data-stage={stage}>
      <ColumnHeader stage={stage} totals={totals} onAdd={onAdd} />
      <div className="col-figures">
        <div className="num col-value" data-testid="column-value">
          {formatMoney(totals.value)}
        </div>
        <div className="num col-expected" data-testid="column-expected">
          {formatMoney(totals.expected)} expected
        </div>
        <div className="col-bar" style={{ background: c.soft }} aria-hidden="true">
          <div style={{ width: `${share}%`, background: c.fill }} />
        </div>
      </div>
      <SortableContext id={stage} items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={`col-cards${isOver ? ' over' : ''}`}>
          {deals.map((d) => (
            <DealCard key={d.id} deal={d} />
          ))}
          {deals.length === 0 && <div className="col-empty serif">No deals here. Drag one in.</div>}
        </div>
      </SortableContext>
    </section>
  );
}
