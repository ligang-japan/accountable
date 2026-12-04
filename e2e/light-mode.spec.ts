import { readdirSync } from 'node:fs';
import { expect, test, useCapturedApi, type Page } from './fixtures';

/**
 * dark-mode SC4 (R10.6, decision 17): light mode looks exactly as it did before dark mode.
 * The references in `light-mode.spec.ts-snapshots/` were taken from the code before the change.
 * The top bar's right-hand group (search box, mode toggle, Add deal) is hidden in the page
 * screenshots, because the toggle moves the search box; the search box and Add deal are
 * compared on their own instead.
 */

test.use({ viewport: { width: 1280, height: 900 }, timezoneId: 'UTC' });

const HIDE_TOP_BAR_RIGHT = '.topbar .global-search, .topbar .global-search ~ * { visibility: hidden !important; }';

const PAGES = [
  ['dashboard', '/', 'Dashboard'],
  ['organizations', '/organizations', 'Organizations'],
  ['contacts', '/contacts', 'Contacts'],
  ['deals', '/deals', 'Deals'],
  ['pipeline', '/pipeline', 'Pipeline'],
  ['organization-9', '/organizations/9', null],
  ['contact-9', '/contacts/9', null],
  ['deal-4', '/deals/4', null],
] as const;

async function open(page: Page, path: string) {
  await useCapturedApi(page);
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.loading')).toHaveCount(0);
}

/** Pages are compared whole; open overlays are fixed to the window, so those compare the window. */
async function expectPage(page: Page, name: string, fullPage = true) {
  await page.mouse.move(0, 0);
  // Injected rather than passed as `style`, which toHaveScreenshot didn't apply here.
  await page.addStyleTag({ content: HIDE_TOP_BAR_RIGHT });
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage,
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixels: 0,
  });
}

for (const [name, path, heading] of PAGES) {
  test(`${name} looks as before`, async ({ page }) => {
    await open(page, path);
    if (heading) await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expectPage(page, name);
  });
}

test('the search box and Add deal look as before', async ({ page }) => {
  await open(page, '/');
  const topBar = page.locator('.topbar');
  const shot = { animations: 'disabled', caret: 'hide', maxDiffPixels: 0 } as const;
  await expect(topBar.locator('.global-search')).toHaveScreenshot('search-box.png', shot);
  await expect(topBar.getByRole('button', { name: 'Add deal' })).toHaveScreenshot('add-deal-button.png', shot);
});

test('the delete dialog looks as before', async ({ page }) => {
  await open(page, '/deals/4');
  await page.getByRole('button', { name: 'Delete deal' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expectPage(page, 'delete-dialog', false);
});

test('the Add deal side panel looks as before', async ({ page }) => {
  await open(page, '/');
  await page.locator('.topbar').getByRole('button', { name: 'Add deal' }).click();
  await expect(page.getByRole('dialog', { name: 'Add deal' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expectPage(page, 'add-deal-panel', false);
});

test('a toast after saving looks as before', async ({ page }) => {
  await open(page, '/deals/4');
  await page.getByRole('button', { name: 'Edit deal' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit deal' });
  await panel.getByRole('button', { name: 'Save deal' }).click();
  await expect(panel).toBeHidden();
  await expect(page.locator('.toast')).toHaveText('Deal saved.');
  await page.waitForLoadState('networkidle');
  await expectPage(page, 'toast', false);
});

// A reference made on one platform only passes here and fails on the other, as CI runs Linux.
test('every reference exists for both macOS and Linux', () => {
  const files = readdirSync(new URL('./light-mode.spec.ts-snapshots/', import.meta.url));
  const names = new Set(files.map((f) => f.replace(/-(darwin|linux)\.png$/, '')));
  const missing = [...names].flatMap((n) =>
    ['darwin', 'linux'].map((p) => `${n}-${p}.png`).filter((f) => !files.includes(f)),
  );
  expect(missing, 'Make the missing references from the pre-change UI (docs/STATUS.md)').toEqual([]);
});
