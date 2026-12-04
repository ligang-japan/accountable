import { expect, test, useCapturedApi } from './fixtures';

/**
 * dark-mode SC3: screenshots of the dashboard and the pipeline in both modes, for docs/changes/dark-mode/.
 * Not part of `npm test`: run with `DOC_SCREENSHOTS=1 npx playwright test e2e/docs-screenshots.spec.ts`.
 */

test.skip(!process.env.DOC_SCREENSHOTS, 'Set DOC_SCREENSHOTS=1 to write the docs screenshots.');
test.use({ viewport: { width: 1280, height: 900 }, timezoneId: 'UTC' });

const OUT = new URL('../docs/changes/dark-mode/', import.meta.url).pathname;

for (const [name, path] of [
  ['dashboard', '/'],
  ['pipeline', '/pipeline'],
] as const) {
  for (const mode of ['light', 'dark'] as const) {
    test(`${name} in ${mode} mode`, async ({ page }) => {
      await page.addInitScript((m) => localStorage.setItem('accountable.theme', m), mode);
      await useCapturedApi(page);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('.loading')).toHaveCount(0);
      await page.mouse.move(0, 0);
      await page.screenshot({ path: `${OUT}${name}-${mode}.png`, fullPage: true, animations: 'disabled' });
    });
  }
}
