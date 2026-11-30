import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderWithProviders } from '../test-utils';
import ConfirmDialog from './ConfirmDialog';

afterEach(() => vi.unstubAllGlobals());

describe('ConfirmDialog', () => {
  it('says what happens to an organization’s contacts and deals', async () => {
    mockApi({ '/api/organizations/7/delete-impact': { name: 'Northwind Ltd', contacts: 3, deals: 5 } });
    renderWithProviders(
      <ConfirmDialog kind="organizations" id={7} name="Northwind Ltd" onConfirm={vi.fn()} onClose={vi.fn()} />,
    );
    expect(
      await screen.findByText(
        'Delete Northwind Ltd? Its 3 contacts and 5 deals will be kept and left with no organization.',
      ),
    ).toBeInTheDocument();
  });

  it('says what happens to a contact’s deals and activities', async () => {
    mockApi({ '/api/contacts/2/delete-impact': { name: 'Dana Whitfield', deals: 1, activities: 4 } });
    renderWithProviders(
      <ConfirmDialog kind="contacts" id={2} name="Dana Whitfield" onConfirm={vi.fn()} onClose={vi.fn()} />,
    );
    expect(
      await screen.findByText(
        'Delete Dana Whitfield? Their 1 deal will be kept and left with no main contact. 4 activities logged on them will be deleted.',
      ),
    ).toBeInTheDocument();
  });

  it('says a deal’s activities and stage changes go with it', async () => {
    mockApi({ '/api/deals/9/delete-impact': { name: 'Fleet', activities: 2, stage_changes: 1 } });
    renderWithProviders(<ConfirmDialog kind="deals" id={9} name="Fleet" onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(
      await screen.findByText('Delete Fleet? Its 2 activities and 1 stage change will be deleted too.'),
    ).toBeInTheDocument();
  });

  it('only deletes after the counts are shown and Delete is pressed', async () => {
    mockApi({ '/api/organizations/7/delete-impact': { name: 'Empty Co', contacts: 0, deals: 0 } });
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    renderWithProviders(
      <ConfirmDialog kind="organizations" id={7} name="Empty Co" onConfirm={onConfirm} onClose={onClose} />,
    );
    expect(await screen.findByText('Delete Empty Co? It has no contacts or deals.')).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete organization' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalled();
  });

  it('cancels without deleting', async () => {
    mockApi({ '/api/deals/9/delete-impact': { name: 'Fleet', activities: 0, stage_changes: 0 } });
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    renderWithProviders(<ConfirmDialog kind="deals" id={9} name="Fleet" onConfirm={onConfirm} onClose={onClose} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
