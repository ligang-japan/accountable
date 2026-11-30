import type { Deal } from '../api/types';
import { applyMove, boardTotals, columnsOf } from './boardTotals';

const TODAY = '2026-11-18';

let nextId = 1;
function deal(stage: Deal['stage'], value: number, probability: number, extra: Partial<Deal> = {}): Deal {
  const id = nextId++;
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: 'Org',
    contact_id: null,
    contact_name: null,
    stage,
    value,
    probability,
    close_date: '2027-01-10',
    position: id,
    expected_revenue: (value * probability) / 100,
    is_late: false,
    created_at: '',
    updated_at: '',
    ...extra,
  };
}

function board() {
  nextId = 1;
  return [
    deal('New', 10000, 10), // 1
    deal('New', 20000, 10), // 2
    deal('Proposal', 40000, 60), // 3, hand-set probability
    deal('Negotiation', 30000, 75, { close_date: '2026-11-01', is_late: true }), // 4
    deal('Won', 50000, 100, { close_date: '2026-10-01' }), // 5
    deal('Lost', 5000, 0, { close_date: '2026-09-01' }), // 6
  ];
}

describe('boardTotals', () => {
  it('counts open deals only in the board totals', () => {
    const t = boardTotals(board());
    expect(t.open).toEqual({ count: 4, value: 100000, expected: 1000 + 2000 + 24000 + 22500, late: 1 });
  });

  it('gives each column its count, value and expected revenue', () => {
    const t = boardTotals(board());
    expect(t.columns.New).toEqual({ count: 2, value: 30000, expected: 3000 });
    expect(t.columns.Proposal).toEqual({ count: 1, value: 40000, expected: 24000 });
    expect(t.columns.Won).toEqual({ count: 1, value: 50000, expected: 50000 });
    expect(t.columns.Qualified).toEqual({ count: 0, value: 0, expected: 0 });
  });

  it('updates when a card moves between open columns', () => {
    const after = boardTotals(applyMove(board(), { id: 1, stage: 'Negotiation' }, TODAY));
    expect(after.columns.New).toEqual({ count: 1, value: 20000, expected: 2000 });
    expect(after.columns.Negotiation).toEqual({ count: 2, value: 40000, expected: 7500 + 22500 });
    expect(after.open.value).toBe(100000);
    expect(after.open.expected).toBe(2000 + 24000 + 22500 + 7500);
  });

  it('drops a card from the open totals when it moves to Won or Lost', () => {
    const won = boardTotals(applyMove(board(), { id: 3, stage: 'Won' }, TODAY));
    expect(won.open).toEqual({ count: 3, value: 60000, expected: 1000 + 2000 + 22500, late: 1 });
    expect(won.columns.Won).toEqual({ count: 2, value: 90000, expected: 90000 });
    const lost = boardTotals(applyMove(board(), { id: 4, stage: 'Lost' }, TODAY));
    expect(lost.open.late).toBe(0);
    expect(lost.columns.Lost.count).toBe(2);
  });

  it('brings a card back into the totals when it is reopened', () => {
    const reopened = applyMove(board(), { id: 5, stage: 'Proposal' }, TODAY);
    const t = boardTotals(reopened);
    expect(t.open.count).toBe(5);
    expect(t.open.value).toBe(150000);
    expect(t.columns.Proposal.expected).toBe(24000 + 25000);
    // Close date kept, so it shows as late
    expect(t.open.late).toBe(2);
  });
});

describe('applyMove', () => {
  it('sets the usual probability and close date like the server', () => {
    const moved = applyMove(board(), { id: 3, stage: 'Won' }, TODAY).find((d) => d.id === 3)!;
    expect(moved).toMatchObject({
      stage: 'Won',
      probability: 100,
      close_date: TODAY,
      is_late: false,
      expected_revenue: 40000,
    });
  });

  it('keeps a hand-set probability when the stage does not change', () => {
    const moved = applyMove(board(), { id: 3, stage: 'Proposal' }, TODAY).find((d) => d.id === 3)!;
    expect(moved.probability).toBe(60);
  });

  it('places the card between its neighbours', () => {
    const deals = applyMove(board(), { id: 2, stage: 'New', beforeId: 1 }, TODAY);
    expect(columnsOf(deals).New).toEqual([2, 1]);
    const middle = applyMove(board(), { id: 3, stage: 'New', afterId: 1, beforeId: 2 }, TODAY);
    expect(columnsOf(middle).New).toEqual([1, 3, 2]);
    const bottom = applyMove(board(), { id: 4, stage: 'New', afterId: 2 }, TODAY);
    expect(columnsOf(bottom).New).toEqual([1, 2, 4]);
  });
});
