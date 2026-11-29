import { dollars, expect, isoDate, test } from './fixtures';

/** SC6: the dashboard's figures match the data and follow changes. */

test('marking a deal Won raises revenue won and deals won this month', async ({ page }) => {
  await page.goto('/');
  const revenue = dollars(await page.getByTestId('revenue-this-month').textContent());
  const won = Number(await page.getByTestId('deals-won-this-month').textContent());
  const open = dollars(await page.getByTestId('open-value').textContent());

  await page.goto('/deals');
  await page.getByRole('link', { name: 'Larkspur – Loyalty analytics' }).click();
  const value = dollars(await page.locator('.figure .v').first().textContent());
  await page.getByRole('button', { name: 'Edit deal' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit deal' });
  await panel.getByLabel('Stage').selectOption('Won');
  await panel.getByRole('button', { name: 'Save deal' }).click();
  await expect(panel).toBeHidden();

  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByTestId('revenue-this-month')).toHaveText(`$${(revenue + value).toLocaleString('en-US')}`);
  await expect(page.getByTestId('deals-won-this-month')).toHaveText(String(won + 1));
  await expect(page.getByTestId('open-value')).toHaveText(`$${(open - value).toLocaleString('en-US')}`);
  await expect(page.getByTestId('recent-activity').first()).toContainText('Moved from Proposal to Won');
});

test('a follow-up due today shows under Today, and leaves when marked done', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('link', { name: 'Greta Holm' }).click();
  await page.getByRole('button', { name: 'Log activity' }).click();
  const panel = page.getByRole('dialog', { name: 'Log activity' });
  await panel.getByLabel('Description').fill('Send Greta the plant visit agenda');
  await panel.getByLabel('Follow-up date (optional)').fill(isoDate());
  await panel.getByRole('button', { name: 'Log activity' }).click();
  await expect(panel).toBeHidden();

  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Dashboard' }).click();
  const today = page.getByRole('group', { name: 'Today' });
  const item = today.getByTestId('follow-up').filter({ hasText: 'Send Greta the plant visit agenda' });
  await expect(item).toBeVisible();
  await expect(item).toContainText('Greta Holm');
  await expect(today.locator('h3 .n')).toHaveText('3');

  await item.getByRole('checkbox', { name: 'Mark done: Send Greta the plant visit agenda' }).click();
  await expect(item).toHaveCount(0);
  await expect(today.locator('h3 .n')).toHaveText('2');
  await page.reload();
  await expect(page.getByRole('group', { name: 'Today' }).getByText('Send Greta the plant visit agenda')).toHaveCount(0);
});

test('overdue follow-ups are tinted and counted, and All follow-ups lists the later ones', async ({ page }) => {
  await page.goto('/');
  const overdue = page.getByRole('group', { name: 'Overdue' });
  await expect(overdue.getByTestId('follow-up')).toHaveCount(4);
  await expect(overdue.getByTestId('follow-up').first()).toHaveCSS('background-color', 'rgb(253, 227, 233)');
  await expect(page.getByRole('group', { name: 'Next 7 days' }).getByTestId('follow-up')).toHaveCount(4);
  await page.getByRole('button', { name: 'All follow-ups' }).click();
  const all = page.getByRole('dialog', { name: 'All follow-ups' });
  await expect(all.getByRole('group', { name: 'Later' }).getByTestId('follow-up')).toHaveCount(2);
  await expect(all.getByRole('group', { name: 'Next 7 days' }).getByTestId('follow-up')).toHaveCount(5);
});

test('the line chart switches between revenue and deals, and all three charts render', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Revenue won by month' })).toBeVisible();
  await page.getByRole('button', { name: 'Deals', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Deals', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Deals won by month' })).toBeVisible();
  await expect(page.locator('[data-testid="revenue-line"] .recharts-area-dots circle, [data-testid="revenue-line"] .recharts-dot')).not.toHaveCount(0);
  await expect(page.locator('[data-testid="won-lost-bars"] .recharts-bar-rectangle').first()).toBeVisible();
  await expect(page.getByTestId('funnel-segment')).toHaveCount(5);
  await expect(page.getByTestId('funnel-moved-on').first()).toContainText('moved on');
});
