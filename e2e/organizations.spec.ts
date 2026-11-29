import { expect, nav, row, test } from './fixtures';

/** SC2, SC3 for organizations. */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Organizations');
});

test('the table shows the spec’s columns', async ({ page }) => {
  const headers = await page.locator('table.data thead th').allTextContents();
  expect(headers.map((h) => h.trim()).filter((h) => h && h !== 'Actions')).toEqual(['Name', 'Industry', 'Website', 'Contacts', 'Open deals', 'Open value']);
  await expect(row(page, 'Larkspur Retail')).toContainText('Retail');
  await expect(row(page, 'Larkspur Retail')).toContainText('larkspurretail.com');
});

test('add with a validation message, then find it and keep it after a reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Add organization' }).click();
  const panel = page.getByRole('dialog', { name: 'Add organization' });
  await panel.getByLabel('Name').fill('   ');
  await panel.getByRole('button', { name: 'Add organization' }).click();
  await expect(panel.getByText('Enter a name.')).toBeVisible();
  await expect(panel.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true');

  await panel.getByLabel('Name').fill('  Northwind Ltd  ');
  await panel.getByLabel('Industry').fill('Logistics');
  await panel.getByLabel('Website').fill('northwind.com');
  await panel.getByRole('button', { name: 'Add organization' }).click();
  await expect(panel).toBeHidden();
  await expect(page.getByText('Organization saved.')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('NORTHWIND');
  await expect(page.locator('table.data tbody tr')).toHaveCount(1);
  await expect(row(page, 'Northwind Ltd')).toContainText('Logistics');

  await page.reload();
  await expect(row(page, 'Northwind Ltd')).toBeVisible();
});

test('search with no match offers to clear it', async ({ page }) => {
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('zzzz');
  await expect(page.getByText('No organizations match “zzzz”.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('table.data tbody tr')).not.toHaveCount(0);
});

test('sort by a column, both ways, with an arrow', async ({ page }) => {
  const names = () => page.locator('table.data tbody tr td:first-child').allTextContents();
  const sortedAsc = [...(await names())].sort((a, b) => a.localeCompare(b));
  expect(await names()).toEqual(sortedAsc);
  await page.getByRole('button', { name: /^Name/ }).click();
  await expect(page.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending');
  expect(await names()).toEqual([...sortedAsc].reverse());

  await page.getByRole('button', { name: /^Open value/ }).click();
  await expect(page.getByRole('columnheader', { name: /Open value/ })).toHaveAttribute('aria-sort', 'ascending');
  const values = (await page.locator('table.data tbody tr td:nth-child(6)').allTextContents()).map((v) => Number(v.replace(/\D/g, '')));
  expect(values).toEqual([...values].sort((a, b) => a - b));
});

test('edit from the table', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Solano Tools' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit organization' });
  await expect(panel.getByLabel('Name')).toHaveValue('Solano Tools');
  await panel.getByLabel('Industry').fill('Tools and hardware');
  await panel.getByRole('button', { name: 'Save organization' }).click();
  await expect(panel).toBeHidden();
  await expect(row(page, 'Solano Tools')).toContainText('Tools and hardware');
  await page.reload();
  await expect(row(page, 'Solano Tools')).toContainText('Tools and hardware');
});

test('delete says what happens to linked records, and does it', async ({ page }) => {
  const contactsCount = Number(await row(page, 'Larkspur Retail').locator('td').nth(3).textContent());
  await page.getByRole('button', { name: 'Delete Larkspur Retail' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(`Delete Larkspur Retail? Its ${contactsCount} contacts and 3 deals will be kept and left with no organization.`);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(row(page, 'Larkspur Retail')).toBeVisible();

  await page.getByRole('button', { name: 'Delete Larkspur Retail' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete organization' }).click();
  await expect(row(page, 'Larkspur Retail')).toHaveCount(0);

  await nav(page, 'Deals');
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('Larkspur –');
  await expect(page.locator('table.data tbody tr')).toHaveCount(3);
  for (const r of await page.locator('table.data tbody tr').all()) await expect(r).toContainText('No organization');

  await nav(page, 'Contacts');
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('larkspurretail.com');
  await expect(page.locator('table.data tbody tr')).toHaveCount(contactsCount);
  for (const r of await page.locator('table.data tbody tr').all()) await expect(r).toContainText('No organization');

  await page.reload();
  await nav(page, 'Organizations');
  await expect(row(page, 'Larkspur Retail')).toHaveCount(0);
});

test('the record page shows linked records, and Edit and Delete work there', async ({ page }) => {
  await page.getByRole('link', { name: 'Halcyon Freight' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Halcyon Freight' })).toBeVisible();
  const contacts = page.getByRole('region', { name: 'Contacts' }).or(page.locator('section[aria-labelledby="org-contacts"]'));
  await expect(contacts.getByRole('link').first()).toBeVisible();
  await expect(page.locator('section[aria-labelledby="org-deals"]')).toContainText('Fleet tracking rollout');
  await expect(page.getByRole('list', { name: 'Timeline' }).getByTestId('timeline-entry').first()).toBeVisible();

  await page.getByRole('button', { name: 'Edit organization' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit organization' });
  await panel.getByLabel('Notes').fill('Met at the logistics fair.');
  await panel.getByRole('button', { name: 'Save organization' }).click();
  await expect(page.getByText('Met at the logistics fair.')).toBeVisible();

  await page.getByRole('button', { name: 'Delete organization' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('will be kept and left with no organization');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete organization' }).click();
  await expect(page).toHaveURL(/\/organizations$/);
  await expect(row(page, 'Halcyon Freight')).toHaveCount(0);
});
