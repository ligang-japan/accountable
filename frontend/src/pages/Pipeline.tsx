import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { keys, useDeals, useRefreshAll } from '../api/hooks';
import type { Deal } from '../api/types';
import StageSplitBar from '../components/charts/StageSplitBar';
import { useToast } from '../components/Toast';
import { useUi } from '../components/UiProvider';
import { applyMove, boardTotals, columnsOf, type Move } from '../lib/boardTotals';
import { formatMoney } from '../lib/money';
import { OPEN_STAGES, STAGES, type Stage } from '../lib/stages';
import ClosedColumn from './pipeline/ClosedColumn';
import Column from './pipeline/Column';
import { CardFace, dragState } from './pipeline/DealCard';
import { LoadState } from './LoadState';

type Columns = Record<Stage, number[]>;

const stageOfColumnId = (id: UniqueIdentifier): Stage | null => {
  const s = String(id);
  return s.startsWith('column-') ? (s.slice(7) as Stage) : null;
};

function findStage(cols: Columns, id: UniqueIdentifier): Stage | null {
  const direct = stageOfColumnId(id);
  if (direct) return direct;
  return STAGES.find((s) => cols[s].includes(Number(id))) ?? null;
}

const announcements = (
  name: (id: UniqueIdentifier) => string,
  where: (id: UniqueIdentifier | undefined) => string,
) => ({
  onDragStart: ({ active }: { active: { id: UniqueIdentifier } }) =>
    `Picked up ${name(active.id)}. Use the arrow keys to move it, Space to drop it, Escape to cancel.`,
  onDragOver: ({ active, over }: { active: { id: UniqueIdentifier }; over: { id: UniqueIdentifier } | null }) =>
    over ? `${name(active.id)} is over ${where(over.id)}.` : `${name(active.id)} is no longer over a column.`,
  onDragEnd: ({ active, over }: { active: { id: UniqueIdentifier }; over: { id: UniqueIdentifier } | null }) =>
    over ? `${name(active.id)} was dropped in ${where(over.id)}.` : `${name(active.id)} was dropped.`,
  onDragCancel: ({ active }: { active: { id: UniqueIdentifier } }) => `Moving ${name(active.id)} was cancelled.`,
});

/** The column's order once the card is dropped: over another card in the column, it takes that card's place. */
function droppedOrder(list: number[], id: number, overId: UniqueIdentifier): number[] {
  const overCard = Number(overId);
  if (stageOfColumnId(overId) || overCard === id || !list.includes(overCard)) return list;
  return arrayMove(list, list.indexOf(id), list.indexOf(overCard));
}

interface Neighbours {
  afterId: number | null;
  beforeId: number | null;
}

/** The cards directly above and below a card in a column. */
function neighbours(list: number[], id: number): Neighbours {
  const i = list.indexOf(id);
  return { afterId: list[i - 1] ?? null, beforeId: list[i + 1] ?? null };
}

function sameNeighbours(a: Neighbours, b: Neighbours): boolean {
  return a.afterId === b.afterId && a.beforeId === b.beforeId;
}

export default function Pipeline() {
  const query = useDeals();
  const qc = useQueryClient();
  const ui = useUi();
  const toast = useToast();
  const refresh = useRefreshAll();
  const deals = useMemo(() => query.data ?? [], [query.data]);
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals]);

  const [columns, setColumns] = useState<Columns>(() => columnsOf(deals));
  const [activeId, setActiveId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const startStage = useRef<Stage | null>(null);
  const startColumns = useRef<Columns | null>(null);

  // Follow the server's order whenever no card is being dragged.
  const [synced, setSynced] = useState({ deals, activeId });
  if (synced.deals !== deals || synced.activeId !== activeId) {
    setSynced({ deals, activeId });
    if (activeId === null) setColumns(columnsOf(deals));
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  );

  const move = useMutation({
    mutationFn: (m: Move) =>
      api<Deal>('POST', `/deals/${m.id}/move`, {
        stage: m.stage,
        before_id: m.beforeId ?? null,
        after_id: m.afterId ?? null,
      }),
    onMutate: async (m) => {
      // Optimistic update (R7.3): stop any refetch that could overwrite it, then show the move at once.
      await qc.cancelQueries({ queryKey: keys.deals });
      const previous = qc.getQueryData<Deal[]>(keys.deals);
      if (previous) qc.setQueryData<Deal[]>(keys.deals, applyMove(previous, m));
      return { previous };
    },
    onError: (_e, _m, context) => {
      if (context?.previous) qc.setQueryData(keys.deals, context.previous);
      toast('The move wasn’t saved, so the deal is back where it was. Try again.', 'error');
    },
    onSettled: () => refresh(),
  });

  const totals = useMemo(() => boardTotals(deals), [deals]);

  function onDragStart({ active }: DragStartEvent) {
    setActiveId(Number(active.id));
    startStage.current = findStage(columns, active.id);
    startColumns.current = columns;
  }

  // Moving across columns while dragging, so the card makes room where it will land.
  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const from = findStage(columns, active.id);
    const to = findStage(columns, over.id);
    if (!from || !to || from === to) return;
    setColumns((cols) => {
      const id = Number(active.id);
      const target = cols[to].filter((x) => x !== id);
      let index: number;
      if (stageOfColumnId(over.id)) index = to === 'Won' || to === 'Lost' ? 0 : target.length;
      else {
        const overIndex = target.indexOf(Number(over.id));
        const below =
          active.rect.current.translated &&
          over.rect &&
          active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
        index = overIndex + (below ? 1 : 0);
      }
      target.splice(index, 0, id);
      return { ...cols, [from]: cols[from].filter((x) => x !== id), [to]: target };
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    dragState.endedAt = Date.now();
    const id = Number(active.id);
    setActiveId(null);
    if (!over) {
      if (startColumns.current) setColumns(startColumns.current);
      return;
    }
    const stage = findStage(columns, active.id);
    if (!stage) return;
    const list = droppedOrder(columns[stage], id, over.id);
    const { afterId, beforeId } = neighbours(list, id);
    const original = stage === startStage.current ? (startColumns.current?.[stage] ?? []) : [];
    const unchanged = original.includes(id) && sameNeighbours(neighbours(original, id), { afterId, beforeId });
    setColumns({ ...columns, [stage]: list });
    if (!unchanged) move.mutate({ id, stage, afterId, beforeId });
  }

  function onDragCancel() {
    dragState.endedAt = Date.now();
    setActiveId(null);
    if (startColumns.current) setColumns(startColumns.current);
  }

  const dealsIn = (stage: Stage) => columns[stage].map((id) => byId.get(id)).filter((d): d is Deal => !!d);
  const active = activeId !== null ? byId.get(activeId) : undefined;
  const nameOf = (id: UniqueIdentifier) => byId.get(Number(id))?.name ?? 'The deal';
  const whereOf = (id: UniqueIdentifier | undefined) => {
    if (id === undefined) return 'nowhere';
    const stage = findStage(columns, id);
    return stage ? `the ${stage} column` : 'the board';
  };

  return (
    <main className="page">
      <LoadState query={query} title="Pipeline">
        {() => (
          <>
            <section className="midnight pipe-hero" aria-label="Pipeline summary">
              <div className="pipe-hero-top">
                <h1>Pipeline</h1>
                <span className="serif pipe-hint">Drag a deal to move it on.</span>
                <dl className="pipe-figures">
                  <div>
                    <dt className="lab">Open value</dt>
                    <dd className="big" data-testid="board-open-value">
                      {formatMoney(totals.open.value)}
                    </dd>
                  </div>
                  <div>
                    <dt className="lab">Expected revenue</dt>
                    <dd className="big" data-testid="board-expected">
                      {formatMoney(totals.open.expected)}
                    </dd>
                  </div>
                  <div>
                    <dt className="lab">Open deals</dt>
                    <dd className="big" data-testid="board-open-count">
                      {totals.open.count}
                    </dd>
                  </div>
                  <div>
                    <dt className="lab">Running late</dt>
                    <dd className="big late" data-testid="board-late">
                      {totals.open.late}
                    </dd>
                  </div>
                </dl>
              </div>
              <StageSplitBar parts={OPEN_STAGES.map((s) => ({ stage: s, value: totals.columns[s].value }))} />
            </section>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDragEnd={onDragEnd}
              onDragCancel={onDragCancel}
              accessibility={{ announcements: announcements(nameOf, whereOf) }}
            >
              <div className="board">
                {OPEN_STAGES.map((stage) => (
                  <Column
                    key={stage}
                    stage={stage}
                    deals={dealsIn(stage)}
                    totals={totals.columns[stage]}
                    onAdd={() => ui.openForm({ kind: 'deal', defaults: { stage } })}
                  />
                ))}
                {(['Won', 'Lost'] as Stage[]).map((stage) => (
                  <ClosedColumn
                    key={stage}
                    stage={stage}
                    deals={dealsIn(stage)}
                    totals={totals.columns[stage]}
                    expanded={!!expanded[stage]}
                    onToggle={() => setExpanded((e) => ({ ...e, [stage]: !e[stage] }))}
                    onAdd={() => ui.openForm({ kind: 'deal', defaults: { stage } })}
                  />
                ))}
              </div>
              <DragOverlay dropAnimation={null}>
                {active ? (
                  <div className={`dcard overlay-card${active.is_late ? ' late' : ''}`}>
                    <CardFace deal={active} />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </>
        )}
      </LoadState>
    </main>
  );
}
