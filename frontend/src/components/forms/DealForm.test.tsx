import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Deal } from '../../api/types';
import { mockApi, renderWithProviders } from '../../test-utils';
import DealForm from './DealForm';

afterEach(() => vi.unstubAllGlobals());

const deal: Deal = {
  id: 4,
  name: 'Fleet tracking',
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: 'Proposal',
  value: 48000,
  probability: 60,
  close_date: '2026-12-18',
  position: 1,
  expected_revenue: 28800,
  is_late: false,
  created_at: '2026-11-01T10:00:00',
  updated_at: '2026-11-01T10:00:00',
};

beforeEach(() => {
  mockApi({ '/api/organizations': [{ id: 1, name: 'Northwind Ltd' }], '/api/contacts': [] });
});

describe('DealForm', () => {
  it('shows the new stage’s usual probability when the stage changes', async () => {
    renderWithProviders(<DealForm onDone={vi.fn()} />);
    const probability = screen.getByLabelText('Probability (%)');
    expect(probability).toHaveValue('10');
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Negotiation');
    expect(probability).toHaveValue('75');
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Lost');
    expect(probability).toHaveValue('0');
  });

  it('keeps a hand-set probability until the stage changes', async () => {
    renderWithProviders(<DealForm record={deal} onDone={vi.fn()} />);
    const probability = screen.getByLabelText('Probability (%)');
    expect(probability).toHaveValue('60');
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Negotiation');
    expect(probability).toHaveValue('75');
  });

  it('with a stage change, sends a probability only when one was typed', async () => {
    const patchBody = async (typed: string | null) => {
      const fetchMock = mockApi({
        '/api/organizations': [{ id: 1, name: 'Northwind Ltd' }],
        '/api/contacts': [],
        '/api/deals/4': deal,
      });
      const onDone = vi.fn();
      const view = renderWithProviders(<DealForm record={deal} onDone={onDone} />);
      await userEvent.selectOptions(screen.getByLabelText('Stage'), 'Negotiation');
      if (typed !== null) {
        await userEvent.clear(screen.getByLabelText('Probability (%)'));
        await userEvent.type(screen.getByLabelText('Probability (%)'), typed);
      }
      await userEvent.click(screen.getByRole('button', { name: 'Save deal' }));
      await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
      view.unmount();
      const patch = fetchMock.mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === 'PATCH');
      return JSON.parse((patch![1] as RequestInit).body as string);
    };
    expect(await patchBody(null)).not.toHaveProperty('probability');
    expect((await patchBody('60')).probability).toBe(60);
  });

  it('starts at the stage it was opened with', () => {
    renderWithProviders(<DealForm defaults={{ stage: 'Qualified' }} onDone={vi.fn()} />);
    expect(screen.getByLabelText('Stage')).toHaveValue('Qualified');
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('25');
  });

  it('shows "No organization" for a deal that lost it, and lets it save without one', async () => {
    const fetchMock = mockApi({
      '/api/organizations': [{ id: 1, name: 'Northwind Ltd' }],
      '/api/contacts': [],
      '/api/deals/4': deal,
    });
    const onDone = vi.fn();
    renderWithProviders(<DealForm record={deal} onDone={onDone} />);
    expect(screen.getByRole('combobox', { name: 'Organization' })).toHaveAttribute('placeholder', 'No organization');
    await userEvent.click(screen.getByRole('button', { name: 'Save deal' }));
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
    const patch = fetchMock.mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === 'PATCH');
    expect(JSON.parse((patch![1] as RequestInit).body as string).organization_id).toBeNull();
  });

  it('requires an organization when adding, with the message under the field', async () => {
    renderWithProviders(<DealForm onDone={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Name'), 'Fleet');
    await userEvent.type(screen.getByLabelText('Value (USD)'), '1000');
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(await screen.findByText('Choose an organization.')).toBeInTheDocument();
  });
});
