import { render, screen, waitFor } from '@testing-library/react';
import SidePanel from './SidePanel';

describe('SidePanel', () => {
  it('starts in the field the form marks with data-autofocus', async () => {
    render(
      <SidePanel open title="Add activity" onClose={vi.fn()}>
        <select aria-label="Type" />
        <textarea aria-label="Description" data-autofocus />
      </SidePanel>,
    );
    await waitFor(() => expect(screen.getByLabelText('Description')).toHaveFocus());
  });

  it('falls back to the first focusable element when no field is marked', async () => {
    render(
      <SidePanel open title="Edit" onClose={vi.fn()}>
        <input aria-label="Name" />
      </SidePanel>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus());
  });
});
