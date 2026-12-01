import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiFixtures, fakeApi, renderApp } from '../test-utils';

const dashboard = apiFixtures['/dashboard'];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 2, 10, 0));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Dashboard', () => {
  it('shows the headline figures', async () => {
    fakeApi();
    renderApp('/');
    expect(await screen.findByTestId('revenue-12m')).toHaveTextContent('$1,080,000');
    expect(screen.getByTestId('greeting')).toHaveTextContent('Good morning.December is your best month this year.');
    expect(screen.getByTestId('open-value')).toHaveTextContent('$1,510,000');
    expect(screen.getByTestId('expected-revenue')).toHaveTextContent('$602,350');
    expect(screen.getByTestId('overdue-count')).toHaveTextContent('4');
    expect(screen.getByText('20 open deals, 4 running late')).toBeInTheDocument();
    expect(screen.getByText('34% of entered value won')).toBeInTheDocument();
    expect(screen.getByText('18% vs Nov')).toBeInTheDocument();
    expect(screen.getByText('Same as Nov')).toBeInTheDocument();
  });

  it('greets with the date, and shows falls and a first month’s rise', async () => {
    fakeApi({
      '/dashboard': {
        ...dashboard,
        greeting_fact: { kind: 'date', date: '2026-12-02' },
        revenue_won_this_month: 50000,
        revenue_won_last_month: 0,
        deals_won_this_month: 1,
        deals_won_last_month: 3,
        won_share_of_entered: null,
        recent_activity: [],
      },
    });
    renderApp('/');
    expect(await screen.findByTestId('greeting')).toHaveTextContent('Today is Wednesday 2 December.');
    expect(screen.getByText('up from $0 in Nov')).toBeInTheDocument();
    expect(screen.getByText('2 vs Nov')).toBeInTheDocument();
    expect(screen.getByLabelText('down')).toBeInTheDocument();
    expect(screen.queryByText(/of entered value won/)).not.toBeInTheDocument();
    expect(screen.getByText('Nothing has happened yet.')).toBeInTheDocument();
  });

  it('switches the line chart between revenue and deals', async () => {
    fakeApi();
    renderApp('/');
    await screen.findByTestId('revenue-12m');
    expect(screen.getByRole('heading', { name: 'Revenue won by month' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Deals' }));
    expect(screen.getByRole('heading', { name: 'Deals won by month' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Revenue' }));
    expect(screen.getByRole('heading', { name: 'Revenue won by month' })).toBeInTheDocument();
  });

  it('lists follow-ups by when they are due, with at most 4 for the next 7 days', async () => {
    fakeApi();
    renderApp('/');
    const overdue = await screen.findByRole('group', { name: 'Overdue' });
    expect(within(overdue).getAllByTestId('follow-up')).toHaveLength(4);
    expect(within(overdue).getByText('Due 26 Nov')).toBeInTheDocument();
    const today = screen.getByRole('group', { name: 'Today' });
    expect(within(today).getAllByText('Today', { selector: '.due' })).toHaveLength(2);
    const week = screen.getByRole('group', { name: 'Next 7 days' });
    expect(within(week).getAllByTestId('follow-up')).toHaveLength(4);
    expect(within(week).getByText('and 1 more')).toBeInTheDocument();
  });

  it('shows every follow-up, including later ones, in the side panel', async () => {
    fakeApi();
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: 'All follow-ups' }));
    const panel = screen.getByRole('dialog', { name: 'All follow-ups' });
    expect(within(panel).getAllByTestId('follow-up')).toHaveLength(13);
    expect(within(panel).getByRole('group', { name: 'Later' })).toHaveTextContent('Send the renewal reminder');
    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('says so when a column has no follow-ups', async () => {
    fakeApi({ '/follow-ups': { overdue: [], today: [], next_7_days: [], later: [] } });
    renderApp('/');
    expect(await screen.findByText('Nothing overdue.')).toBeInTheDocument();
    expect(screen.getByText('Nothing due today.')).toBeInTheDocument();
    expect(screen.getByText('Nothing in the next week.')).toBeInTheDocument();
  });

  it('marks a follow-up done when it is ticked', async () => {
    const calls = fakeApi();
    renderApp('/');
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark done: Call Freya about revised pricing' }));
    expect(await screen.findByText('Follow-up done.')).toBeInTheDocument();
    expect(calls).toContainEqual({ method: 'PATCH', path: '/activities/207', body: { done: true } });
  });

  it('says so when marking a follow-up done fails', async () => {
    fakeApi({ '/activities/207': new Response(null, { status: 500 }) });
    renderApp('/');
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark done: Call Freya about revised pricing' }));
    expect(await screen.findByText('Something went wrong on our side. Try again.')).toBeInTheDocument();
  });

  it('links recent activity to its deal or contact', async () => {
    fakeApi();
    renderApp('/');
    const entries = await screen.findAllByTestId('recent-activity');
    expect(entries).toHaveLength(10);
    expect(within(entries[0]).getByRole('link', { name: 'Redwick – Telematics' })).toBeInTheDocument();
    expect(within(entries[0]).getByLabelText('Stage change')).toBeInTheDocument();
    expect(within(entries[7]).getByRole('link', { name: /Isla Grant/ })).toBeInTheDocument();
  });

  it('offers to try again when the dashboard cannot load', async () => {
    const calls = fakeApi({ '/dashboard': new Response(null, { status: 500 }) });
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(calls.filter((c) => c.path === '/dashboard').length).toBeGreaterThan(1);
  });
});
