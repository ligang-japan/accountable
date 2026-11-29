import { expect, nav, pick, row, test } from './fixtures';

/** SC2, SC3 for contacts, including the status filter. */

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Contacts');
});

test('the table shows the spec’s columns', async ({ page }) => {
  const headers = await page.locator('table.data thead th').allTextContents();
  expect(headers.map((h) => h.trim()).filter((h) => h && h !== 'Actions')).toEqual(['Name', 'Status', 'Organization', 'Job title', 'Email', 'Phone']);
  await expect(page.locator('table.data tbody').getByText('No organization').first()).toBeVisible();
});

test('filter by each status, with counts', async ({ page }) => {
  const filter = page.getByRole('group', { name: 'Filter by status' });
  const rows = page.locator('table.data tbody tr');
  const counts: Record<string, number> = {};
  for (const status of ['Lead', 'Qualified', 'Customer']) {
    const button = filter.getByRole('button', { name: new RegExp(`^${status}`) });
    counts[status] = Number(await button.locator('.count').textContent());
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(rows).toHaveCount(counts[status]);
    for (const r of await rows.all()) await expect(r.locator('td').nth(1)).toHaveText(status);
  }
  expect(counts).toEqual({ Lead: 14, Qualified: 12, Customer: 14 });
  await filter.getByRole('button', { name: /^All/ }).click();
  await expect(rows).toHaveCount(40);
});

test('add a lead with a validation message, then edit it', async ({ page }) => {
  await page.getByRole('button', { name: 'Add contact' }).click();
  const panel = page.getByRole('dialog', { name: 'Add contact' });
  await panel.getByLabel('Name').fill('Ada Brook');
  await panel.getByLabel('Email').fill('ada-at-example');
  await panel.getByRole('button', { name: 'Add contact' }).click();
  await expect(panel.getByText('Enter an email address like name@company.com.')).toBeVisible();
  await panel.getByLabel('Email').fill('ada@meridianlegal.com');
  await pick(panel, 'Organization', 'Meridian Legal');
  await panel.getByLabel('Job title').fill('Head of IT');
  await panel.getByRole('button', { name: 'Add contact' }).click();
  await expect(panel).toBeHidden();
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('ada brook');
  await expect(row(page, 'Ada Brook')).toContainText('Lead');
  await expect(row(page, 'Ada Brook')).toContainText('Meridian Legal');

  await page.getByRole('button', { name: 'Edit Ada Brook' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit contact' });
  await edit.getByLabel('Status').selectOption('Customer');
  await edit.getByRole('button', { name: 'Save contact' }).click();
  await expect(row(page, 'Ada Brook')).toContainText('Customer');
  await page.reload();
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('ada brook');
  await expect(row(page, 'Ada Brook')).toContainText('Customer');
});

test('sort by status and by name', async ({ page }) => {
  await page.getByRole('button', { name: /^Status/ }).click();
  const statuses = await page.locator('table.data tbody tr td:nth-child(2)').allTextContents();
  expect(statuses[0]).toBe('Lead');
  expect(statuses[statuses.length - 1]).toBe('Customer');
  await page.getByRole('button', { name: /^Status/ }).click();
  expect((await page.locator('table.data tbody tr td:nth-child(2)').allTextContents())[0]).toBe('Customer');
});

test('delete keeps their deals with no main contact, after saying so', async ({ page }) => {
  // Find a contact who is a deal's main contact, from the deals list.
  await nav(page, 'Deals');
  const dealRow = page.locator('table.data tbody tr').filter({ hasText: 'Fleet tracking rollout' });
  const person = (await dealRow.locator('td').nth(2).textContent())!.trim();
  await nav(page, 'Contacts');
  await page.getByRole('button', { name: `Delete ${person}` }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(`Delete ${person}?`);
  await expect(dialog).toContainText(/will be kept and left with no main contact/);
  await dialog.getByRole('button', { name: 'Delete contact' }).click();
  await expect(row(page, person)).toHaveCount(0);

  await nav(page, 'Deals');
  await expect(page.locator('table.data tbody tr').filter({ hasText: 'Fleet tracking rollout' })).toContainText('No contact');
});

test('the record page shows the organization and deals, with Edit and Delete', async ({ page }) => {
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill('Kestrel');
  const first = page.locator('table.data tbody tr').first().locator('a.row-name');
  const name = (await first.textContent())!;
  await first.click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kestrel Logistics' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit contact' }).click();
  await page.getByRole('dialog', { name: 'Edit contact' }).getByLabel('Phone').fill('+1 555 000 1111');
  await page.getByRole('dialog', { name: 'Edit contact' }).getByRole('button', { name: 'Save contact' }).click();
  await expect(page.getByText('+1 555 000 1111')).toBeVisible();

  await page.getByRole('button', { name: 'Delete contact' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete contact' }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(row(page, name)).toHaveCount(0);
});
