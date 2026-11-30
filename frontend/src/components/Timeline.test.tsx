import { screen, within } from '@testing-library/react';
import type { Activity } from '../api/types';
import { renderWithProviders } from '../test-utils';
import Timeline from './Timeline';

const NOW = new Date(2026, 10, 18, 15, 30);

const base: Activity = {
  id: 1,
  type: 'Call',
  contact_id: null,
  contact_name: null,
  deal_id: 5,
  deal_name: 'Fleet tracking',
  organization_id: 2,
  organization_name: 'Northwind Ltd',
  description: 'Call about pricing',
  occurred_at: '2026-11-18T14:20:00',
  follow_up_date: null,
  done: false,
  from_stage: null,
  to_stage: null,
  created_at: '2026-11-18T14:20:00',
  updated_at: '2026-11-18T14:20:00',
};

const entries: Activity[] = [
  { ...base, id: 1 },
  {
    ...base,
    id: 2,
    type: 'stage_change',
    description: 'Moved from Proposal to Negotiation',
    occurred_at: '2026-11-17T09:00:00',
    from_stage: 'Proposal',
    to_stage: 'Negotiation',
  },
  {
    ...base,
    id: 3,
    type: 'Email',
    description: 'Sent the quote',
    occurred_at: '2026-03-03T10:00:00',
    follow_up_date: '2026-11-10',
  },
  {
    ...base,
    id: 4,
    type: 'Note',
    description: 'Check in',
    follow_up_date: '2026-11-18',
    deal_id: null,
    deal_name: null,
    contact_id: 8,
    contact_name: 'Dana Whitfield',
  },
  { ...base, id: 5, type: 'Note', description: 'Old follow-up', follow_up_date: '2026-11-25', done: true },
  { ...base, id: 6, type: 'Note', description: 'Upcoming', follow_up_date: '2026-11-25' },
];

const entry = (text: string) => screen.getByText(text).closest('li')!;

describe('Timeline', () => {
  it('shows an icon for each type, the description and when', () => {
    renderWithProviders(<Timeline entries={entries} owner={{ kind: 'deal', id: 5 }} now={NOW} />);
    expect(within(entry('Call about pricing')).getByLabelText('Call')).toBeInTheDocument();
    expect(within(entry('Call about pricing')).getByText('Today 14:20')).toBeInTheDocument();
    expect(within(entry('Moved from Proposal to Negotiation')).getByLabelText('Stage change')).toBeInTheDocument();
    expect(within(entry('Moved from Proposal to Negotiation')).getByText('Yesterday 09:00')).toBeInTheDocument();
    expect(within(entry('Sent the quote')).getByLabelText('Email')).toBeInTheDocument();
    expect(within(entry('Sent the quote')).getByText('3 Mar 2026')).toBeInTheDocument();
  });

  it('keeps the order it is given (newest first from the API)', () => {
    renderWithProviders(<Timeline entries={entries} now={NOW} />);
    const items = screen.getAllByTestId('timeline-entry');
    expect(within(items[0]).getByText('Call about pricing')).toBeInTheDocument();
    expect(within(items[1]).getByText('Moved from Proposal to Negotiation')).toBeInTheDocument();
  });

  it('shows the linked record only when it is another record', () => {
    renderWithProviders(<Timeline entries={entries} owner={{ kind: 'deal', id: 5 }} now={NOW} />);
    expect(within(entry('Call about pricing')).queryByRole('link')).toBeNull();
    expect(within(entry('Check in')).getByRole('link', { name: 'Dana Whitfield, Northwind Ltd' })).toHaveAttribute(
      'href',
      '/contacts/8',
    );
  });

  it('links to the deal on a contact or organization page', () => {
    renderWithProviders(<Timeline entries={entries} owner={{ kind: 'organization', id: 2 }} now={NOW} />);
    expect(within(entry('Call about pricing')).getByRole('link', { name: 'Fleet tracking' })).toHaveAttribute(
      'href',
      '/deals/5',
    );
  });

  it('shows follow-up state: overdue, due today, due, done', () => {
    renderWithProviders(<Timeline entries={entries} now={NOW} />);
    expect(within(entry('Sent the quote')).getByText('Overdue, 10 Nov')).toHaveClass('overdue');
    expect(within(entry('Check in')).getByText('Due today')).toHaveClass('today');
    expect(within(entry('Upcoming')).getByText('Due 25 Nov')).toHaveClass('due');
    expect(within(entry('Old follow-up')).getByText('Done, 25 Nov')).toHaveClass('done');
  });

  it('offers mark done only for follow-ups', () => {
    renderWithProviders(<Timeline entries={entries} now={NOW} />);
    expect(within(entry('Upcoming')).getByRole('button', { name: 'Mark done: Upcoming' })).toBeInTheDocument();
    expect(within(entry('Call about pricing')).queryByRole('button', { name: /Mark done/ })).toBeNull();
  });

  it('has no edit or delete on stage changes', () => {
    renderWithProviders(<Timeline entries={entries} now={NOW} />);
    expect(within(entry('Moved from Proposal to Negotiation')).queryAllByRole('button')).toHaveLength(0);
    expect(
      within(entry('Call about pricing')).getByRole('button', { name: 'Edit activity: Call about pricing' }),
    ).toBeInTheDocument();
    expect(
      within(entry('Call about pricing')).getByRole('button', { name: 'Delete activity: Call about pricing' }),
    ).toBeInTheDocument();
  });
});
