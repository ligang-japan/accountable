import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../lib/theme';

/** The light/dark switch in the top bar (R10.1): a Moon in light mode, a Sun in dark. */
export default function ThemeToggle() {
  const { mode, toggle } = useTheme();
  const dark = mode === 'dark';
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      className="btn theme-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
    >
      <Icon size={16} aria-hidden="true" data-icon={dark ? 'sun' : 'moon'} />
    </button>
  );
}
