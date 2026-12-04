import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyTheme, readTheme, THEME_KEY } from './theme';

const html = () => document.documentElement;

function blockStorage() {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  html().removeAttribute('data-theme');
});

describe('readTheme (R10.2, R10.4)', () => {
  it('is light with nothing saved, an unknown value, or storage that throws', () => {
    expect(readTheme()).toBe('light');
    localStorage.setItem(THEME_KEY, 'purple');
    expect(readTheme()).toBe('light');
    blockStorage();
    expect(readTheme()).toBe('light');
  });

  it('is dark when dark is saved', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    expect(readTheme()).toBe('dark');
  });
});

describe('applyTheme', () => {
  it('puts dark mode on the page and saves it', () => {
    applyTheme('dark');
    expect(html()).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('takes dark mode off the page and saves light', () => {
    applyTheme('dark');
    applyTheme('light');
    expect(html()).not.toHaveAttribute('data-theme');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
  });

  it('still switches the page when saving fails', () => {
    blockStorage();
    applyTheme('dark');
    expect(html()).toHaveAttribute('data-theme', 'dark');
  });
});

describe('the script in index.html', () => {
  const indexHtml = readFileSync(join(__dirname, '..', '..', 'index.html'), 'utf8');
  const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/)![1];
  const run = () => new Function(script)();

  it('reads the same key as lib/theme', () => {
    expect(script).toContain(`'${THEME_KEY}'`);
  });

  it('sets dark mode before the app loads when dark is saved, and nothing otherwise', () => {
    run();
    expect(html()).not.toHaveAttribute('data-theme');
    localStorage.setItem(THEME_KEY, 'dark');
    run();
    expect(html()).toHaveAttribute('data-theme', 'dark');
  });

  it('comes before the stylesheets and does not throw when storage is blocked', () => {
    expect(indexHtml.indexOf('<script>')).toBeLessThan(indexHtml.indexOf('rel="stylesheet"'));
    blockStorage();
    expect(run).not.toThrow();
    expect(html()).not.toHaveAttribute('data-theme');
  });
});
