/**
 * Board figures the browser works out itself, so they change the moment a card
 * moves (R7.4). Totals and expected revenue count open deals only (R3.8).
 * `applyMove` mirrors the backend's stage rules for the optimistic update (R7.3).
 */
import type { Deal } from '../api/types';
import { todayISO } from './dates';
import { CLOSED_STAGES, OPEN_STAGES, STAGES, USUAL_PROBABILITY, isOpen, type Stage } from './stages';

export interface ColumnTotals {
  count: number;
  value: number;
  expected: number;
}

export interface BoardTotals {
  open: ColumnTotals & { late: number };
  columns: Record<Stage, ColumnTotals>;
}

const expectedOf = (d: Pick<Deal, 'value' | 'probability'>) => (d.value * d.probability) / 100;

export function boardTotals(deals: Deal[]): BoardTotals {
  const columns = Object.fromEntries(STAGES.map((s) => [s, { count: 0, value: 0, expected: 0 }])) as Record<
    Stage,
    ColumnTotals
  >;
  const open = { count: 0, value: 0, expected: 0, late: 0 };
  for (const d of deals) {
    const c = columns[d.stage];
    c.count++;
    c.value += d.value;
    c.expected += expectedOf(d);
    if (isOpen(d.stage)) {
      open.count++;
      open.value += d.value;
      open.expected += expectedOf(d);
      if (d.is_late) open.late++;
    }
  }
  for (const s of STAGES) columns[s].expected = Math.round(columns[s].expected * 100) / 100;
  open.expected = Math.round(open.expected * 100) / 100;
  return { open, columns };
}

/** Cards per column, top to bottom. */
export function columnsOf(deals: Deal[]): Record<Stage, number[]> {
  const sorted = [...deals].sort((a, b) => a.position - b.position || a.id - b.id);
  const cols = Object.fromEntries(STAGES.map((s) => [s, [] as number[]])) as Record<Stage, number[]>;
  for (const d of sorted) cols[d.stage].push(d.id);
  return cols;
}

export interface Move {
  id: number;
  stage: Stage;
  /** The card directly above the drop point, if any. */
  afterId?: number | null;
  /** The card directly below the drop point, if any. */
  beforeId?: number | null;
}

/** A position between the cards above and below the drop point, either of which may be missing. */
function positionBetween(above?: number, below?: number): number {
  if (above !== undefined && below !== undefined) return (above + below) / 2;
  if (above !== undefined) return above + 1;
  if (below !== undefined) return below - 1;
  return 1;
}

/**
 * The deals list after a move, as the server will make it: new stage, its usual
 * probability, close date today on Won or Lost, late recomputed, and a position
 * between the neighbours.
 */
export function applyMove(deals: Deal[], move: Move, today: string = todayISO()): Deal[] {
  const byId = new Map(deals.map((d) => [d.id, d]));
  const deal = byId.get(move.id);
  if (!deal) return deals;
  const above = move.afterId != null ? byId.get(move.afterId)?.position : undefined;
  const below = move.beforeId != null ? byId.get(move.beforeId)?.position : undefined;
  const position = positionBetween(above, below);

  const changed = deal.stage !== move.stage;
  const probability = changed ? USUAL_PROBABILITY[move.stage] : deal.probability;
  const close_date = changed && CLOSED_STAGES.includes(move.stage) ? today : deal.close_date;
  const is_late = (OPEN_STAGES as string[]).includes(move.stage) && close_date !== null && close_date < today;
  const moved: Deal = {
    ...deal,
    stage: move.stage,
    probability,
    close_date,
    position,
    is_late,
    expected_revenue: Math.round(deal.value * probability) / 100,
  };
  return deals.map((d) => (d.id === move.id ? moved : d));
}
