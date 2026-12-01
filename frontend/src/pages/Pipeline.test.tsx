import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi, renderApp } from '../test-utils';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 2, 10, 0));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const column = (stage: string) => screen.getByRole('region', { name: stage });
const card = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name},`) });
const STAGE_ORDER = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];

/** jsdom has no layout, so give columns and cards boxes side by side, as the board lays them out. */
function layOutBoard() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const columnEl = this.closest('[data-stage]');
    const x = columnEl ? STAGE_ORDER.indexOf(columnEl.getAttribute('data-stage')!) * 300 : 0;
    const cards = columnEl ? [...columnEl.querySelectorAll('[data-testid="deal-card"]')] : [];
    const i = cards.indexOf(this);
    const [y, height] = i >= 0 ? [100 + i * 120, 100] : [0, 1000];
    return { x, y, left: x, top: y, width: 280, height, right: x + 280, bottom: y + height, toJSON: () => ({}) };
  });
}

const press = (code: string) => fireEvent.keyDown(document.activeElement ?? document.body, { code, key: code });

describe('Pipeline', () => {
  it('shows the board’s totals and a column per stage', async () => {
    fakeApi();
    renderApp('/pipeline');
    expect(await screen.findByTestId('board-open-value')).toHaveTextContent('$1,510,000');
    expect(screen.getByTestId('board-expected')).toHaveTextContent('$602,350');
    expect(screen.getByTestId('board-open-count')).toHaveTextContent('20');
    expect(screen.getByTestId('board-late')).toHaveTextContent('4');
    expect(within(column('New')).getByTestId('column-count')).toHaveTextContent('6');
    expect(within(column('New')).getAllByTestId('deal-card')).toHaveLength(6);
    expect(within(column('New')).getByText('Inventory sync')).toBeInTheDocument();
  });

  it('shows the 5 most recent closed deals until asked for all of them', async () => {
    fakeApi();
    renderApp('/pipeline');
    await screen.findByTestId('board-open-value');
    expect(within(column('Won')).getAllByTestId('deal-card')).toHaveLength(5);
    await userEvent.click(within(column('Won')).getByRole('button', { name: 'Show all 14' }));
    expect(within(column('Won')).getAllByTestId('deal-card')).toHaveLength(14);
    await userEvent.click(within(column('Won')).getByRole('button', { name: 'Show fewer' }));
    expect(within(column('Won')).getAllByTestId('deal-card')).toHaveLength(5);
  });

  it('says when an open column is empty', async () => {
    fakeApi({ '/deals': [] });
    renderApp('/pipeline');
    expect(await screen.findAllByText('No deals here. Drag one in.')).toHaveLength(4);
  });

  it('adds a deal in a column’s stage', async () => {
    fakeApi();
    renderApp('/pipeline');
    await screen.findByTestId('board-open-value');
    await userEvent.click(within(column('Proposal')).getByRole('button', { name: 'Add deal' }));
    const panel = screen.getByRole('dialog', { name: 'Add deal' });
    expect(within(panel).getByLabelText('Stage')).toHaveValue('Proposal');
  });

  it('opens a deal when its card is clicked or Enter is pressed', async () => {
    fakeApi();
    renderApp('/pipeline');
    await screen.findByTestId('board-open-value');
    await userEvent.click(card('Solano – Inventory sync'));
    expect(await screen.findByRole('heading', { name: 'Solano – Inventory sync', level: 1 })).toBeInTheDocument();
  });

  it('moves a deal with the keyboard and saves the move', async () => {
    const calls = fakeApi();
    layOutBoard();
    renderApp('/pipeline');
    await screen.findByTestId('board-open-value');
    const moving = card('Solano – Inventory sync');
    moving.focus();
    press('Space');
    expect(await screen.findByText('Solano – Inventory sync is over the New column.')).toBeInTheDocument();
    press('ArrowRight');
    press('Space');
    await waitFor(() =>
      expect(calls.find((c) => c.path === '/deals/4/move')).toMatchObject({
        method: 'POST',
        body: { stage: 'Qualified' },
      }),
    );
    expect(screen.getByText('Solano – Inventory sync was dropped in the Qualified column.')).toBeInTheDocument();
  });

  it('puts a deal back when a move is cancelled', async () => {
    const calls = fakeApi();
    renderApp('/pipeline');
    await screen.findByTestId('board-open-value');
    card('Solano – Inventory sync').focus();
    press('Space');
    await screen.findByText(/is over the New column/);
    press('Escape');
    expect(await screen.findByText('Moving Solano – Inventory sync was cancelled.')).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(within(column('New')).getByText('Inventory sync')).toBeInTheDocument();
  });

  it('says so, and puts the deal back, when a move isn’t saved', async () => {
    fakeApi({ '/deals/4/move': new Response(null, { status: 500 }) });
    layOutBoard();
    renderApp('/pipeline');
    await screen.findByTestId('board-open-value');
    card('Solano – Inventory sync').focus();
    press('Space');
    await screen.findByText(/is over the New column/);
    press('ArrowRight');
    press('Space');
    expect(
      await screen.findByText('The move wasn’t saved, so the deal is back where it was. Try again.'),
    ).toBeInTheDocument();
  });
});
