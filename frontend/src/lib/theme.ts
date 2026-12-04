import { useCallback, useState } from 'react';

/** Light or dark, kept in the browser (R10.2, decision 15). index.html reads the same key before the first paint. */
export type ThemeMode = 'light' | 'dark';

export const THEME_KEY = 'accountable.theme';

/** The saved mode: anything but `dark`, or storage that can't be read, means light (R10.4). */
export function readTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Show the mode at once, then save it; a failed save still leaves the mode on for this visit. */
export function applyTheme(mode: ThemeMode) {
  if (mode === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Storage is blocked: the mode lasts until the page closes.
  }
}

/** The mode on the page now (index.html sets the saved one before the first paint). */
export const currentTheme = (): ThemeMode =>
  document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

/** The mode on screen, and a way to flip it. */
export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(currentTheme);
  const toggle = useCallback(() => {
    const next = mode === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setMode(next);
  }, [mode]);
  return { mode, toggle };
}
