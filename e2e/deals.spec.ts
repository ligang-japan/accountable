import { expect, longDate, nav, pick, row, test } from './fixtures';

/** SC2, SC3 for deals. */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Deals');
});

test('the table shows the spec’s columns and Late tags', async ({ page }) => {
  const headers = await page.locator('table.data thead th').allTextContents();
  expect(headers.map((h) => h.trim()).filter((h) => h && h !== 'Actions')).toEqual([
    'Name',
    'Organization',
    'Main contact',
    'Stage',
    'Value (USD)',
    'Probability',
    'Expected revenue',
    'Close date',
  ]);
  await expect(page.locator('table.data tbody .tag.late')).toHaveCount(4);
  await expect(row(page, 'Copperfield – Supplier portal')).toContainText('Late');
});

test('add a deal: messages under fields, usual probability, then it is in the list', async ({ page }) => {
  await page.locator('.title-row').getByRole('button', { name: 'Add deal' }).click();
  const panel = page.getByRole('dialog', { name: 'Add deal' });
  await panel.getByRole('button', { name: 'Add deal' }).click();
  await expect(panel.getByText('Enter a name.')).toBeVisible();
  await expect(panel.getByText('Choose an organization.')).toBeVisible();
  await expect(panel.getByText('Enter a value in US dollars.')).toBeVisible();

  await panel.getByLabel('Name', { exact: true }).fill('Solano – Tool tracking');
  await pick(panel, 'Organization', 'Solano Tools');
  await panel.getByLabel('Value (USD)').fill('12.5');
  await panel.getByRole('button', { name: 'Add deal' }).click();
  await expect(panel.getByText('Enter a whole number of dollars, 0 or more.')).toBeVisible();
  await panel.getByLabel('Value (USD)').fill('64000');
  await panel.getByLabel('Stage').selectOption('Proposal');
  await expect(panel.getByLabel('Probability (%)')).toHaveValue('50');
  await panel.getByRole('button', { name: 'Add deal' }).click();
  await expect(panel).toBeHidden();

  await page.getByRole('searchbox', { name: 'Search deals' }).fill('tool tracking');
  const r = row(page, 'Solano – Tool tracking');
  await expect(r).toContainText('Proposal');
  await expect(r).toContainText('$64,000');
  await expect(r).toContainText('50%');
  await expect(r).toContainText('$32,000');
  await page.reload();
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('tool tracking');
  await expect(row(page, 'Solano – Tool tracking')).toBeVisible();
});

test('sort by value both ways', async ({ page }) => {
  const values = async () => (await page.locator('table.data tbody tr td:nth-child(5)').allTextContents()).map((v) => Number(v.replace(/\D/g, '')));
  await page.getByRole('button', { name: /^Value/ }).click();
  const asc = await values();
  expect(asc).toEqual([...asc].sort((a, b) => a - b));
  await page.getByRole('button', { name: /^Value/ }).click();
  const desc = await values();
  expect(desc).toEqual([...asc].reverse());
});

test('editing the stage to Won sets probability 100% and close date today', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Ostrander – Quality module' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit deal' });
  await panel.getByLabel('Stage').selectOption('Won');
  await expect(panel.getByLabel('Probability (%)')).toHaveValue('100');
  await panel.getByRole('button', { name: 'Save deal' }).click();
  await expect(panel).toBeHidden();
  const r = row(page, 'Ostrander – Quality module');
  await expect(r).toContainText('Won');
  await expect(r).toContainText('100%');
  await expect(r).toContainText(longDate());
});

test('delete says the activities go too, and the deal is gone from its organization', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete Meridian – Document workflow' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(/^Delete deal.*Delete Meridian – Document workflow\? Its .*stage change.* will be deleted too\./);
  await dialog.getByRole('button', { name: 'Delete deal' }).click();
  await expect(row(page, 'Meridian – Document workflow')).toHaveCount(0);

  await nav(page, 'Organizations');
  await page.getByRole('link', { name: 'Meridian Legal' }).click();
  await expect(page.locator('section[aria-labelledby="org-deals"]')).not.toContainText('Document workflow');
  await expect(page.getByRole('list', { name: 'Timeline' })).not.toContainText('Document workflow');
});

test('the record page shows the deal, with Edit and Delete', async ({ page }) => {
  await page.getByRole('link', { name: 'Bluefin – Risk dashboard' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Bluefin – Risk dashboard' })).toBeVisible();
  await expect(page.getByTestId('deal-probability')).toHaveText('90%');
  await expect(page.getByRole('link', { name: 'Bluefin Capital' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit deal' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit deal' });
  await panel.getByLabel('Value (USD)').fill('140000');
  await panel.getByRole('button', { name: 'Save deal' }).click();
  await expect(page.getByText('$140,000').first()).toBeVisible();
  // A hand-set probability is kept when the stage doesn't change
  await expect(page.getByTestId('deal-probability')).toHaveText('90%');

  await page.getByRole('button', { name: 'Delete deal' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete deal' }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await expect(row(page, 'Bluefin – Risk dashboard')).toHaveCount(0);
});
