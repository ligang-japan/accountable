import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi, renderApp } from './test-utils';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 2, 10, 0));
  fakeApi();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('moves between sections from the top bar', async () => {
    renderApp('/');
    const sections = screen.getByRole('navigation', { name: 'Sections' });
    await userEvent.click(within(sections).getByRole('link', { name: 'Organizations' }));
    expect(await screen.findByRole('link', { name: 'Solano Tools' })).toBeInTheDocument();
    await userEvent.click(within(sections).getByRole('link', { name: 'Pipeline' }));
    expect(await screen.findByRole('heading', { name: 'Pipeline', level: 1 })).toBeInTheDocument();
  });

  it('shows a not-found page for an unknown address', () => {
    renderApp('/nowhere');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('shows the mode toggle between the search box and Add deal (R10.1)', () => {
    renderApp('/');
    const topBar = within(screen.getByRole('banner'));
    const search = topBar.getByRole('combobox', { name: 'Search everything' });
    const toggle = topBar.getByRole('button', { name: 'Dark mode' });
    const addDeal = topBar.getByRole('button', { name: 'Add deal' });
    const comesAfter = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(comesAfter(search, toggle)).toBe(true);
    expect(comesAfter(toggle, addDeal)).toBe(true);
  });

  it('opens the Add deal form from the top bar', async () => {
    renderApp('/');
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(await screen.findByRole('dialog', { name: 'Add deal' })).toBeInTheDocument();
  });
});

describe('GlobalSearch', () => {
  const search = () => screen.getByRole('combobox', { name: 'Search everything' });

  it('finds organizations, contacts and deals by name and opens the chosen one', async () => {
    renderApp('/');
    await screen.findByTestId('revenue-12m');
    await userEvent.type(search(), 'solano');
    const results = screen.getByRole('listbox', { name: 'Search results' });
    const options = within(results).getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Solano Tools'),
        expect.stringContaining('Nina Kowalski'),
        expect.stringContaining('Solano – Inventory sync'),
      ]),
    );
    await userEvent.click(within(results).getByRole('option', { name: /Solano – Inventory sync/ }));
    expect(await screen.findByRole('heading', { name: 'Solano – Inventory sync' })).toBeInTheDocument();
    expect(search()).toHaveValue('');
  });

  it('moves through results with the arrow keys and opens one with Enter', async () => {
    renderApp('/');
    await screen.findByTestId('revenue-12m');
    await userEvent.type(search(), 'solano');
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');
    const chosen = screen.getAllByRole('option')[1].textContent ?? '';
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByRole('heading', { name: chosen.split(' · ')[0] })).toBeInTheDocument();
  });

  it('says when nothing matches, and closes with Escape', async () => {
    renderApp('/');
    await screen.findByTestId('revenue-12m');
    await userEvent.type(search(), 'zzz');
    expect(screen.getByText('Nothing matches “zzz”.')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox', { name: 'Search results' })).not.toBeInTheDocument();
  });
});
