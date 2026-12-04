import { cards, column, drag, expect, nav, test, type Locator, type Page } from './fixtures';

/** dark-mode SC2 (R10.1–R10.5): the mode toggle works everywhere and is remembered. */

const LIGHT_BG = 'rgb(240, 244, 245)';
const DARK_BG = 'rgb(4, 35, 46)';
const BLACK = 'rgb(0, 0, 0)';
const RAISED = 'rgb(10, 42, 53)';
const MIDNIGHT = 'rgb(7, 59, 76)';
const SEA_MIST = 'rgb(205, 216, 219)';
const WHITE = 'rgb(255, 255, 255)';

const toggle = (page: Page) => page.getByRole('button', { name: 'Dark mode' });
const style = (el: Locator, prop: 'backgroundColor' | 'color') => el.evaluate((e, p) => getComputedStyle(e)[p], prop);
const bodyBg = (page: Page) => style(page.locator('body'), 'backgroundColor');

async function expectDark(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect.poll(() => bodyBg(page)).toBe(DARK_BG);
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
}

async function goDark(page: Page) {
  await page.goto('/');
  await toggle(page).click();
  await expectDark(page);
}

test('opens in light mode by default', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  expect(await bodyBg(page)).toBe(LIGHT_BG);
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
});

test('the toggle switches the page to dark at once, with no reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('revenue-12m')).toBeVisible();
  let navigations = 0;
  page.on('framenavigated', () => navigations++);
  await toggle(page).click();
  await expectDark(page);
  expect(await style(page.locator('.panel').first(), 'backgroundColor')).toBe(BLACK);
  expect(await style(page.locator('.topbar'), 'backgroundColor')).toBe(BLACK);
  expect(navigations).toBe(0);
});

test('dark mode is remembered after a reload, on every section and after a restart', async ({ page, context }) => {
  await goDark(page);
  await page.reload();
  await expectDark(page);
  for (const section of ['Organizations', 'Contacts', 'Deals', 'Pipeline'] as const) {
    await nav(page, section);
    await expectDark(page);
  }
  await page.goto('/deals/1');
  await expectDark(page);

  const later = await context.newPage();
  await later.goto('/');
  await expectDark(later);
});

test('dark mode is on at the first paint, so light never flashes', async ({ page }) => {
  // The first animation frame runs just before the browser first paints the page.
  await page.addInitScript(() => {
    localStorage.setItem('accountable.theme', 'dark');
    requestAnimationFrame(() => {
      sessionStorage.setItem('firstPaintBg', getComputedStyle(document.body ?? document.documentElement).backgroundColor);
    });
  });
  await page.goto('/');
  await expect(toggle(page)).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('firstPaintBg'))).toBe(DARK_BG);
});

test('pressing it again goes back to light, and light is saved', async ({ page }) => {
  await goDark(page);
  await toggle(page).click();
  await page.reload();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  expect(await bodyBg(page)).toBe(LIGHT_BG);
  expect(await page.evaluate(() => localStorage.getItem('accountable.theme'))).toBe('light');
});

test('works from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Search everything' }).focus();
  await page.keyboard.press('Tab');
  await expect(toggle(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expectDark(page);
});

test('with storage blocked it opens light and still switches for the visit', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage is blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  await toggle(page).click();
  await expectDark(page);
});

test('side panels, dialogs, toasts and chart tooltips follow dark mode', async ({ page }) => {
  await goDark(page);

  const tile = page.locator('.won-lost svg');
  await tile.hover({ position: { x: 380, y: 150 } });
  const tip = page.locator('.chart-tip');
  await expect(tip).toBeVisible();
  expect([await style(tip, 'backgroundColor'), await style(tip, 'color')]).toEqual([RAISED, SEA_MIST]);
  // The hover band has no light outline in dark mode.
  const band = page.locator('.won-lost .chart-cursor');
  expect(await band.evaluate((e) => getComputedStyle(e).stroke)).toBe('rgba(0, 0, 0, 0)');

  await page.locator('.topbar').getByRole('button', { name: 'Add deal' }).click();
  const panel = page.getByRole('dialog', { name: 'Add deal' });
  expect([await style(panel, 'backgroundColor'), await style(panel, 'color')]).toEqual([BLACK, SEA_MIST]);
  // Native controls (date picker, select menus) are drawn dark too.
  const closeDate = panel.getByLabel('Expected close date');
  expect(await closeDate.evaluate((e) => getComputedStyle(e).colorScheme)).toBe('dark');
  await panel.getByRole('button', { name: 'Cancel' }).click();

  await page.goto('/deals/4');
  await page.getByRole('button', { name: 'Delete deal' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  expect([await style(dialog, 'backgroundColor'), await style(dialog, 'color')]).toEqual([BLACK, SEA_MIST]);
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await page.getByRole('button', { name: 'Edit deal' }).click();
  await page.getByRole('dialog', { name: 'Edit deal' }).getByRole('button', { name: 'Save deal' }).click();
  const toast = page.locator('.toast');
  await expect(toast).toHaveText('Deal saved.');
  // Toasts are Midnight with white text in both modes.
  expect([await style(toast, 'backgroundColor'), await style(toast, 'color')]).toEqual([MIDNIGHT, WHITE]);
});

test('the pipeline works in dark mode, with late cards on the dark Raspberry tint', async ({ page }) => {
  await goDark(page);
  await nav(page, 'Pipeline');
  const late = page.locator('.dcard.late').first();
  expect(await style(late, 'backgroundColor')).toBe('rgb(43, 13, 20)');

  const card = cards(page, 'New').first();
  const id = await card.getAttribute('data-deal-id');
  await drag(page, card, cards(page, 'Proposal').nth(1), 'top');
  await expect(column(page, 'Proposal').locator(`[data-deal-id="${id}"]`)).toBeVisible();
});
