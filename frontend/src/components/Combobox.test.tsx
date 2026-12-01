import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Combobox from './Combobox';

const options = [
  { id: 1, label: 'Northwind Ltd', sub: 'Logistics' },
  { id: 2, label: 'Solano Tools', sub: 'Manufacturing' },
];

function setup(value: number | null = null) {
  const onChange = vi.fn();
  render(
    <Combobox label="Organization" options={options} value={value} onChange={onChange} noneLabel="No organization" />,
  );
  return { onChange, input: screen.getByRole('combobox', { name: 'Organization' }) };
}

describe('Combobox', () => {
  it('offers "none" first, and picks with the arrow keys and Enter', async () => {
    const { onChange, input } = setup(2);
    expect(input).toHaveValue('Solano Tools');
    await userEvent.click(input);
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'No organization',
      'Northwind Ltd · Logistics',
      'Solano Tools · Manufacturing',
    ]);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{Enter}');
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('searches labels and their details, and says when nothing matches', async () => {
    const { input } = setup();
    await userEvent.type(input, 'manuf');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Solano Tools · Manufacturing']);
    await userEvent.clear(input);
    await userEvent.type(input, 'zzz');
    expect(screen.getByText('No matches')).toBeInTheDocument();
  });

  it('chooses "none" with the mouse, and closes with Escape', async () => {
    const { onChange, input } = setup(1);
    await userEvent.click(input);
    await userEvent.click(screen.getByRole('option', { name: 'No organization' }));
    expect(onChange).toHaveBeenCalledWith(null);
    await userEvent.click(input);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
