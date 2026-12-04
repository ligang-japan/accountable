import { expect, nav, test } from './fixtures';

/** SC1: one command, land on the dashboard, sample data on every screen, nothing leaves the computer. */

test('opens on the dashboard with sample data on every screen and no outside requests', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) && url.protocol !== 'data:') outside.push(req.url());
  });

  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Dashboard' })).toHaveClass(/active/);
  await expect(page.getByTestId('greeting')).toContainText(/Good (morning|afternoon|evening)/);
  expect(Number((await page.getByTestId('revenue-12m').textContent())!.replace(/\D/g, ''))).toBeGreaterThan(0);
  await expect(page.getByTestId('open-value')).not.toHaveText('$0');
  await expect(page.getByTestId('overdue-count')).toHaveText('4');
  await expect(page.locator('[data-testid="revenue-line"] svg.recharts-surface')).toBeVisible();
  await expect(page.locator('[data-testid="won-lost-bars"] svg.recharts-surface')).toBeVisible();
  await expect(page.getByTestId('funnel-segment')).toHaveCount(5);
  await expect(page.getByTestId('follow-up').first()).toBeVisible();
  await expect(page.getByTestId('recent-activity')).toHaveCount(10);

  await nav(page, 'Organizations');
  await expect(page.locator('table.data tbody tr')).toHaveCount(15);
  await nav(page, 'Contacts');
  await expect(page.locator('table.data tbody tr')).toHaveCount(40);
  await nav(page, 'Deals');
  await expect(page.locator('table.data tbody tr')).toHaveCount(40);
  await nav(page, 'Pipeline');
  await expect(page.getByTestId('deal-card').first()).toBeVisible();
  await page.locator('table.data, [data-testid="deal-card"]').first().waitFor();

  // Fonts are bundled, so they load with no internet (R1.6, concern 3).
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return ['Instrument Sans', 'Instrument Serif', 'JetBrains Mono'].map((f) => document.fonts.check(`16px "${f}"`));
  });
  expect(fonts).toEqual([true, true, true]);
  expect(outside).toEqual([]);
});

test('every page works at 1024px wide', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/organizations/1', '/contacts/1', '/deals/1']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal scroll on ${path}`).toBeLessThanOrEqual(0);
    // The mode toggle fits in the top bar too (R10.1).
    await expect(page.getByRole('button', { name: 'Dark mode' })).toBeInViewport({ ratio: 1 });
    const topBar = await page.locator('.topbar').evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(topBar, `top bar overflows on ${path}`).toBeLessThanOrEqual(0);
  }
});
