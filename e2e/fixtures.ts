import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const CAPTURED_API_FILE = new URL('../frontend/src/test-fixtures/api.json', import.meta.url);

/** Write the sample data again into the e2e database. */
export function reseed() {
  const result = spawnSync('uv', ['run', 'python', '-m', 'backend.app.seed'], {
    env: process.env,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) throw new Error(`Seeding failed: ${result.stderr}`);
}

let seededFile: string | undefined;

export const test = base.extend<{ consoleGuard: void; expectedConsoleErrors: RegExp[] }>({
  /** Console errors a test causes on purpose, such as a forced failed save. */
  expectedConsoleErrors: [[], { option: true }],
  // Reseed before each spec file, and fail any test that logs a console error or page error.
  consoleGuard: [
    async ({ page, expectedConsoleErrors }, use, testInfo) => {
      if (seededFile !== testInfo.file) {
        reseed();
        seededFile = testInfo.file;
      }
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error' && !expectedConsoleErrors.some((re) => re.test(msg.text()))) errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));
      await use();
      expect(errors, 'Console errors during the test').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
export type { Locator, Page };

/** Drag with the mouse, the way a person does, onto the top, middle or bottom of a target. */
export async function drag(page: Page, source: Locator, target: Locator, where: 'top' | 'middle' | 'bottom' = 'middle') {
  await source.scrollIntoViewIfNeeded();
  const s = (await source.boundingBox())!;
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width / 2 + 8, s.y + s.height / 2 + 8, { steps: 4 });
  const t = (await target.boundingBox())!;
  const y = where === 'top' ? t.y + 6 : where === 'bottom' ? t.y + t.height - 6 : t.y + t.height / 2;
  await page.mouse.move(t.x + t.width / 2, y, { steps: 20 });
  await page.mouse.move(t.x + t.width / 2, y + 1, { steps: 3 });
  await page.mouse.up();
}

export const column = (page: Page, stage: string) => page.locator(`section[aria-label="${stage}"][data-stage]`);
export const cards = (page: Page, stage: string) => column(page, stage).getByTestId('deal-card');

/** Card ids in a column, top to bottom. */
export async function columnIds(page: Page, stage: string): Promise<string[]> {
  return cards(page, stage).evaluateAll((els) => els.map((e) => e.getAttribute('data-deal-id') ?? ''));
}

/** Parse "$1,234,000" into a number. */
export const dollars = (text: string | null) => Number((text ?? '').replace(/[^0-9.-]/g, ''));

/** Go to a section with the top bar tabs. */
export async function nav(page: Page, section: 'Dashboard' | 'Organizations' | 'Contacts' | 'Deals' | 'Pipeline') {
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: section }).click();
  await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible();
}

/** A table row by text. */
export const row = (page: Page, text: string) => page.locator('table.data tbody tr').filter({ hasText: text });

/** "29 Nov 2026" for a local date, as the app shows it. */
export function longDate(d = new Date()) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** "2026-11-29" for a local date. */
export function isoDate(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Pick an option in one of the app's searchable pickers. */
export async function pick(scope: Locator, label: string, option: string) {
  const box = scope.getByRole('combobox', { name: label });
  await box.click();
  await box.fill(option);
  await scope.getByRole('option', { name: option, exact: false }).first().click();
}

/** The day the captured responses were seeded, at 10:00 (as in the Vitest page tests). */
export const CAPTURED_SEED_TIME = '2026-12-02T10:00:00Z';

/**
 * Answer `/api/*` from the responses captured from the seeded backend, and fix the
 * clock at their seed day, so screenshots are the same whatever day they're taken.
 * Use with `timezoneId: 'UTC'`. Changes answer with the record sent, as the Vitest fake does.
 */
export async function useCapturedApi(page: Page) {
  const captured = JSON.parse(readFileSync(CAPTURED_API_FILE, 'utf8')) as Record<string, unknown>;
  await page.clock.setFixedTime(CAPTURED_SEED_TIME);
  // A predicate, not a glob: '**/api/**' would also catch the app's own /src/api/ modules.
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');
    const method = request.method();
    if (method === 'DELETE') return route.fulfill({ status: 204 });
    if (method !== 'GET') return route.fulfill({ json: { id: 999, ...request.postDataJSON() } });
    if (!(path in captured)) return route.fulfill({ status: 404, json: { detail: 'Not found' } });
    return route.fulfill({ json: captured[path] });
  });
}
