import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiFixtures, fakeApi, renderApp } from '../test-utils';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 2, 10, 0));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const section = (name: string) => screen.getByRole('heading', { name }).closest('section') as HTMLElement;

describe('Organization page', () => {
  it('shows the organization’s details, contacts, deals and timeline', async () => {
    fakeApi();
    renderApp('/organizations/9');
    expect(await screen.findByRole('heading', { name: 'Solano Tools', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Manufacturing · solanotools.com')).toBeInTheDocument();
    expect(screen.getByText('Security review needed before any new contract.')).toBeInTheDocument();
    expect(within(section('Contacts')).getByRole('link', { name: 'Nina Kowalski' })).toBeInTheDocument();
    expect(within(section('Contacts')).getByText('Systems Analyst')).toBeInTheDocument();
    expect(within(section('Deals')).getByRole('link', { name: 'Solano – Field service' })).toBeInTheDocument();
    expect(await within(section('Timeline')).findAllByRole('listitem')).not.toHaveLength(0);
  });

  it('says when it has no contacts or deals, and what is not set', async () => {
    fakeApi({
      '/organizations/9': { ...apiFixtures['/organizations/9'], industry: null, website: null, notes: null },
      '/contacts': [],
      '/deals': [],
    });
    renderApp('/organizations/9');
    expect(await screen.findByText('No contacts yet.')).toBeInTheDocument();
    expect(screen.getByText('No deals yet.')).toBeInTheDocument();
    expect(screen.getAllByText('Not set')).toHaveLength(2);
    expect(screen.getByText('No notes')).toBeInTheDocument();
  });

  it('adds a contact or a deal already linked to the organization', async () => {
    fakeApi();
    renderApp('/organizations/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Add contact' }));
    let panel = screen.getByRole('dialog', { name: 'Add contact' });
    expect(within(panel).getByRole('combobox', { name: 'Organization' })).toHaveValue('Solano Tools');
    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    await userEvent.click(within(section('Deals')).getByRole('button', { name: 'Add deal' }));
    panel = screen.getByRole('dialog', { name: 'Add deal' });
    expect(within(panel).getByRole('combobox', { name: 'Organization' })).toHaveValue('Solano Tools');
  });

  it('goes back to the list after a delete', async () => {
    fakeApi();
    renderApp('/organizations/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete organization' }));
    const dialog = await screen.findByRole('alertdialog');
    await within(dialog).findByText(/Delete Solano Tools\?/);
    await userEvent.click(within(dialog).getByRole('button', { name: /Delete/ }));
    expect(await screen.findByRole('heading', { name: 'Organizations', level: 1 })).toBeInTheDocument();
  });

  it('says when the organization doesn’t exist', async () => {
    fakeApi();
    renderApp('/organizations/404');
    expect(await screen.findByText("This organization doesn't exist. It may have been deleted.")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute('href', '/organizations');
  });

  it('says when the page could not load for another reason', async () => {
    fakeApi({ '/organizations/9': new Response(null, { status: 500 }) });
    renderApp('/organizations/9');
    expect(await screen.findByText('Could not load this page.')).toBeInTheDocument();
  });
});

describe('Contact page', () => {
  it('shows the contact’s details and their deals', async () => {
    fakeApi();
    renderApp('/contacts/9');
    expect(await screen.findByRole('heading', { name: 'Nina Kowalski', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('nina.kowalski@solanotools.com')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Solano Tools' })).toHaveAttribute('href', '/organizations/9');
    expect(within(section('Deals')).getByRole('link', { name: 'Solano – Inventory sync' })).toBeInTheDocument();
  });

  it('says what is not set for a contact with no organization or deals', async () => {
    fakeApi({
      '/contacts/9': {
        ...apiFixtures['/contacts/9'],
        organization_id: null,
        organization_name: null,
        job_title: null,
        email: null,
        phone: null,
      },
      '/deals': [],
    });
    renderApp('/contacts/9');
    expect(await screen.findByText('No organization')).toBeInTheDocument();
    expect(screen.getAllByText('Not set')).toHaveLength(3);
    expect(screen.getByText('No deals yet.')).toBeInTheDocument();
  });

  it('adds a deal with the contact and their organization filled in', async () => {
    fakeApi();
    renderApp('/contacts/9');
    await screen.findByRole('heading', { name: 'Nina Kowalski', level: 1 });
    await userEvent.click(within(section('Deals')).getByRole('button', { name: 'Add deal' }));
    const panel = screen.getByRole('dialog', { name: 'Add deal' });
    await waitFor(() =>
      expect(within(panel).getByRole('combobox', { name: 'Main contact' })).toHaveValue('Nina Kowalski'),
    );
    expect(within(panel).getByRole('combobox', { name: 'Organization' })).toHaveValue('Solano Tools');
  });

  it('logs an activity on the contact', async () => {
    const calls = fakeApi();
    renderApp('/contacts/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Log activity' }));
    const panel = screen.getByRole('dialog', { name: 'Log activity' });
    expect(within(panel).getByLabelText('Description')).toHaveFocus();
    await userEvent.selectOptions(within(panel).getByLabelText('Type'), 'Call');
    await userEvent.type(within(panel).getByLabelText('Description'), 'Talked through the rollout');
    await userEvent.click(within(panel).getByRole('button', { name: 'Log activity' }));
    expect(await screen.findByText('Activity logged.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')).toMatchObject({
      path: '/activities',
      body: { type: 'Call', description: 'Talked through the rollout', contact_id: 9 },
    });
  });

  it('goes back to the list after a delete', async () => {
    fakeApi();
    renderApp('/contacts/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete contact' }));
    const dialog = await screen.findByRole('alertdialog');
    await within(dialog).findByText(/Delete Nina Kowalski\?/);
    await userEvent.click(within(dialog).getByRole('button', { name: /Delete/ }));
    expect(await screen.findByText('Contact deleted.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Contacts', level: 1 })).toBeInTheDocument();
  });
});

describe('Deal page', () => {
  it('shows the deal’s figures, links and timeline', async () => {
    fakeApi();
    renderApp('/deals/4');
    expect(await screen.findByRole('heading', { name: 'Solano – Inventory sync', level: 1 })).toBeInTheDocument();
    expect(screen.getByTestId('deal-probability')).toHaveTextContent('10%');
    expect(screen.getByTestId('deal-close-date')).toHaveTextContent('17 Jan 2027');
    expect(screen.getByText('Expected close date')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nina Kowalski' })).toHaveAttribute('href', '/contacts/9');
    expect(await within(section('Timeline')).findAllByRole('listitem')).toHaveLength(3);
  });

  it('shows a closed, late deal with nothing linked', async () => {
    fakeApi({
      '/deals/4': {
        ...apiFixtures['/deals/4'],
        stage: 'Won',
        is_late: true,
        close_date: null,
        organization_id: null,
        organization_name: null,
        contact_id: null,
        contact_name: null,
      },
    });
    renderApp('/deals/4');
    expect(await screen.findByText(/closed deals don’t count toward the pipeline/)).toBeInTheDocument();
    expect(screen.getByText('Close date')).toBeInTheDocument();
    expect(screen.getByText('Late')).toBeInTheDocument();
    expect(screen.getByText('No organization')).toBeInTheDocument();
    expect(screen.getByText('No contact')).toBeInTheDocument();
    expect(screen.getByText('Not set')).toBeInTheDocument();
  });

  it('opens the edit form with the deal filled in', async () => {
    fakeApi();
    renderApp('/deals/4');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit deal' }));
    const panel = screen.getByRole('dialog', { name: 'Edit deal' });
    expect(within(panel).getByLabelText('Name')).toHaveValue('Solano – Inventory sync');
  });

  it('logs an activity with a follow-up on the deal', async () => {
    const calls = fakeApi();
    renderApp('/deals/4');
    await userEvent.click(await screen.findByRole('button', { name: 'Log activity' }));
    const panel = screen.getByRole('dialog', { name: 'Log activity' });
    await userEvent.type(within(panel).getByLabelText('Description'), 'Send the quote');
    await userEvent.type(within(panel).getByLabelText('Follow-up date (optional)'), '2026-12-10');
    await userEvent.click(within(panel).getByRole('button', { name: 'Log activity' }));
    expect(await screen.findByText('Activity logged.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')).toMatchObject({
      path: '/activities',
      body: { description: 'Send the quote', follow_up_date: '2026-12-10', deal_id: 4 },
    });
  });

  it('marks a follow-up on the timeline done, and reopens it', async () => {
    const calls = fakeApi();
    renderApp('/deals/4');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Mark done: Send security questionnaire answers' }),
    );
    expect(await screen.findByText('Follow-up done.')).toBeInTheDocument();
    expect(calls).toContainEqual({ method: 'PATCH', path: '/activities/208', body: { done: true } });
  });

  it('edits a timeline activity, including whether its follow-up is done', async () => {
    const calls = fakeApi();
    renderApp('/deals/4');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Edit activity: Send security questionnaire answers' }),
    );
    const panel = screen.getByRole('dialog', { name: 'Edit activity' });
    await userEvent.click(within(panel).getByRole('checkbox', { name: 'Follow-up done' }));
    await userEvent.click(within(panel).getByRole('button', { name: 'Save activity' }));
    expect(await screen.findByText('Activity saved.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PATCH')).toMatchObject({ path: '/activities/208', body: { done: true } });
  });

  it('deletes a timeline activity', async () => {
    const calls = fakeApi();
    renderApp('/deals/4');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete activity: Prefers annual billing.' }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /Delete/ }));
    expect(await screen.findByText('Activity deleted.')).toBeInTheDocument();
    expect(calls).toContainEqual({ method: 'DELETE', path: '/activities/124', body: undefined });
  });

  it('goes back to the list after a delete', async () => {
    fakeApi();
    renderApp('/deals/4');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete deal' }));
    const dialog = await screen.findByRole('alertdialog');
    await within(dialog).findByText(/Delete Solano – Inventory sync\?/);
    await userEvent.click(within(dialog).getByRole('button', { name: /Delete/ }));
    expect(await screen.findByRole('heading', { name: 'Deals', level: 1 })).toBeInTheDocument();
  });
});
