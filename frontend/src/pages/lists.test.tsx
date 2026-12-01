import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi, renderApp } from '../test-utils';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 2, 10, 0));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const rowOf = (name: string) => screen.getByRole('link', { name }).closest('tr') as HTMLElement;

describe('Organizations', () => {
  it('lists organizations with their figures', async () => {
    fakeApi();
    renderApp('/organizations');
    await screen.findByRole('link', { name: 'Solano Tools' });
    expect(rowOf('Solano Tools')).toHaveTextContent('Manufacturing');
    expect(rowOf('Solano Tools')).toHaveTextContent('$19,000');
  });

  it('adds an organization, checking the name first', async () => {
    const calls = fakeApi();
    renderApp('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: /Add organization/ }));
    const panel = screen.getByRole('dialog', { name: 'Add organization' });
    expect(within(panel).getByLabelText('Name')).toHaveFocus();
    await userEvent.click(within(panel).getByRole('button', { name: 'Add organization' }));
    expect(within(panel).getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
    await userEvent.type(within(panel).getByLabelText('Name'), 'Harbor Freight Co');
    await userEvent.type(within(panel).getByLabelText('Website'), 'harbor.example');
    await userEvent.click(within(panel).getByRole('button', { name: 'Add organization' }));
    expect(await screen.findByText('Organization saved.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')).toMatchObject({
      path: '/organizations',
      body: { name: 'Harbor Freight Co', website: 'harbor.example' },
    });
  });

  it('shows the server’s message under the field it is about', async () => {
    fakeApi({
      '/organizations/9': new Response(
        JSON.stringify({ detail: [{ loc: ['body', 'name'], msg: 'Value error, That name is taken.' }] }),
        { status: 422 },
      ),
    });
    renderApp('/organizations');
    await screen.findByRole('link', { name: 'Solano Tools' });
    await userEvent.click(within(rowOf('Solano Tools')).getByRole('button', { name: /Edit/ }));
    const panel = screen.getByRole('dialog', { name: 'Edit organization' });
    expect(within(panel).getByLabelText('Name')).toHaveValue('Solano Tools');
    await userEvent.click(within(panel).getByRole('button', { name: 'Save organization' }));
    expect(await within(panel).findByText('That name is taken.')).toBeInTheDocument();
  });

  it('shows a message at the top of the form when saving fails for another reason', async () => {
    fakeApi();
    renderApp('/organizations/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit organization' }));
    const panel = screen.getByRole('dialog', { name: 'Edit organization' });
    // The page has loaded; now the save fails.
    fakeApi({ '/organizations/9': new Response(null, { status: 500 }) });
    await userEvent.click(within(panel).getByRole('button', { name: 'Save organization' }));
    expect(await within(panel).findByText('Something went wrong on our side. Try again.')).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deletes an organization after saying what happens to its records', async () => {
    const calls = fakeApi();
    renderApp('/organizations');
    await screen.findByRole('link', { name: 'Solano Tools' });
    await userEvent.click(within(rowOf('Solano Tools')).getByRole('button', { name: /Delete/ }));
    const dialog = await screen.findByRole('alertdialog');
    expect(
      await within(dialog).findByText(
        'Delete Solano Tools? Its 2 contacts and 2 deals will be kept and left with no organization.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Delete/ }));
    expect(await screen.findByText('Organization deleted.')).toBeInTheDocument();
    expect(calls).toContainEqual({ method: 'DELETE', path: '/organizations/9', body: undefined });
  });
});

describe('Contacts', () => {
  it('filters contacts by status, with a count on each filter', async () => {
    fakeApi();
    renderApp('/contacts');
    await screen.findByRole('link', { name: 'Nina Kowalski' });
    const filters = screen.getByRole('group', { name: 'Filter by status' });
    expect(within(filters).getByRole('button', { name: 'All40' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(filters).getByRole('button', { name: 'Customer14' }));
    expect(screen.queryByRole('link', { name: 'Nina Kowalski' })).not.toBeInTheDocument();
    await userEvent.click(within(filters).getByRole('button', { name: 'Lead14' }));
    expect(screen.getByRole('link', { name: 'Nina Kowalski' })).toBeInTheDocument();
    expect(rowOf('Callum Fraser')).toHaveTextContent('No organization');
  });

  it('adds a contact at an organization picked from the list', async () => {
    const calls = fakeApi();
    renderApp('/contacts');
    await userEvent.click(await screen.findByRole('button', { name: /Add contact/ }));
    const panel = screen.getByRole('dialog', { name: 'Add contact' });
    await userEvent.type(within(panel).getByLabelText('Name'), 'Ada Byron');
    await userEvent.selectOptions(within(panel).getByLabelText('Status'), 'Qualified');
    await userEvent.type(within(panel).getByRole('combobox', { name: 'Organization' }), 'solano');
    await userEvent.click(within(panel).getByRole('option', { name: 'Solano Tools' }));
    await userEvent.type(within(panel).getByLabelText('Email'), 'ada@solano.example');
    await userEvent.click(within(panel).getByRole('button', { name: 'Add contact' }));
    expect(await screen.findByText('Contact saved.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'POST')).toMatchObject({
      path: '/contacts',
      body: { name: 'Ada Byron', status: 'Qualified', organization_id: 9, email: 'ada@solano.example' },
    });
  });

  it('edits a contact, keeping what is already set', async () => {
    const calls = fakeApi();
    renderApp('/contacts');
    await screen.findByRole('link', { name: 'Nina Kowalski' });
    await userEvent.click(within(rowOf('Nina Kowalski')).getByRole('button', { name: /Edit/ }));
    const panel = screen.getByRole('dialog', { name: 'Edit contact' });
    expect(within(panel).getByRole('combobox', { name: 'Organization' })).toHaveValue('Solano Tools');
    await userEvent.clear(within(panel).getByLabelText('Job title'));
    await userEvent.type(within(panel).getByLabelText('Job title'), 'Head of IT');
    await userEvent.click(within(panel).getByRole('button', { name: 'Save contact' }));
    expect(await screen.findByText('Contact saved.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === 'PATCH')).toMatchObject({
      path: '/contacts/9',
      body: { job_title: 'Head of IT', organization_id: 9 },
    });
  });
});

describe('Deals', () => {
  it('lists deals with their stage, figures and late close dates', async () => {
    fakeApi();
    renderApp('/deals');
    await screen.findByRole('link', { name: 'Solano – Inventory sync' });
    const row = rowOf('Solano – Inventory sync');
    expect(row).toHaveTextContent('New');
    expect(row).toHaveTextContent('$19,000');
    expect(row).toHaveTextContent('10%');
    expect(row).toHaveTextContent('$1,900');
    expect(rowOf('Ironbridge – Site reporting')).toHaveTextContent('Late');
    expect(rowOf('Solano – Field service')).toHaveTextContent('No contact');
  });

  it('opens the edit form for a deal', async () => {
    fakeApi();
    renderApp('/deals');
    await screen.findByRole('link', { name: 'Solano – Inventory sync' });
    await userEvent.click(within(rowOf('Solano – Inventory sync')).getByRole('button', { name: /Edit/ }));
    expect(screen.getByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument();
  });
});
