import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { THEME_KEY } from '../lib/theme';
import ThemeToggle from './ThemeToggle';

const toggle = () => screen.getByRole('button', { name: 'Dark mode' });
const icon = () => toggle().querySelector('svg')!.getAttribute('data-icon');

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('ThemeToggle (R10.1)', () => {
  it('starts in light mode: not pressed, a Moon, and says what it does', () => {
    render(<ThemeToggle />);
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    expect(icon()).toBe('moon');
    expect(toggle()).toHaveAttribute('title', 'Switch to dark mode');
  });

  it('switches to dark mode on a click and saves it', async () => {
    render(<ThemeToggle />);
    await userEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    expect(icon()).toBe('sun');
    expect(toggle()).toHaveAttribute('title', 'Switch to light mode');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('switches with Enter and Space', async () => {
    render(<ThemeToggle />);
    toggle().focus();
    await userEvent.keyboard('{Enter}');
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('starts pressed when the page opened in dark mode', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    document.documentElement.setAttribute('data-theme', 'dark');
    render(<ThemeToggle />);
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    expect(icon()).toBe('sun');
  });
});
