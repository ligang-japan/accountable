import { expect, isoDate, longDate, test, type Page } from './fixtures';

/** SC5: activities, follow-ups and stage changes on every timeline they belong to. */

const timeline = (page: Page) => page.getByRole('list', { name: 'Timeline' }).getByTestId('timeline-entry');

async function logActivity(page: Page, type: string, text: string, followUp?: string) {
  await page.getByRole('button', { name: 'Log activity' }).click();
  const panel = page.getByRole('dialog', { name: 'Log activity' });
  await panel.getByLabel('Type').selectOption(type);
  await panel.getByLabel('Description').fill(text);
  if (followUp) await panel.getByLabel('Follow-up date (optional)').fill(followUp);
  await panel.getByRole('button', { name: 'Log activity' }).click();
  await expect(panel).toBeHidden();
}

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

test('an activity with a follow-up on a contact shows on the contact and its organization, newest first', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('link', { name: 'Arjun Mehta' }).click();
  await logActivity(page, 'Call', 'Called Arjun about the renewal', isoDate(inDays(3)));
  await expect(timeline(page).first()).toContainText('Called Arjun about the renewal');
  await expect(timeline(page).first()).toContainText(/Today \d\d:\d\d/);
  await expect(timeline(page).first()).toContainText('Due');
  await expect(timeline(page).first().getByLabel('Call', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Bluefin Capital' }).first().click();
  await expect(timeline(page).first()).toContainText('Called Arjun about the renewal');
  await expect(timeline(page).first().getByRole('link', { name: 'Arjun Mehta' })).toBeVisible();
});

test('an activity on a deal shows on the deal, its organization and its main contact', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Halcyon – Fleet tracking rollout' }).click();
  const contactLink = page.locator('dl.details').getByRole('link').nth(1);
  const contact = (await contactLink.textContent())!;
  await logActivity(page, 'Email', 'Sent the rollout plan');
  await expect(timeline(page).first()).toContainText('Sent the rollout plan');

  await contactLink.click();
  await expect(page.getByRole('heading', { level: 1, name: contact })).toBeVisible();
  await expect(timeline(page).first()).toContainText('Sent the rollout plan');
  await expect(timeline(page).first().getByRole('link', { name: 'Halcyon – Fleet tracking rollout' })).toBeVisible();

  await page.goto('/organizations');
  await page.getByRole('link', { name: 'Halcyon Freight' }).click();
  await expect(timeline(page).first()).toContainText('Sent the rollout plan');
});

test('a stage change adds an entry, and marking Won sets the close date to today', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Tidewell – Telehealth add-on' }).click();
  await page.getByRole('button', { name: 'Edit deal' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit deal' });
  await panel.getByLabel('Stage').selectOption('Won');
  await panel.getByRole('button', { name: 'Save deal' }).click();
  await expect(panel).toBeHidden();
  const entry = timeline(page).first();
  await expect(entry).toContainText('Moved from Negotiation to Won');
  await expect(entry.getByLabel('Stage change')).toBeVisible();
  await expect(entry.getByRole('button')).toHaveCount(0); // no edit or delete on stage changes
  await expect(page.getByTestId('deal-close-date')).toHaveText(longDate());
  await expect(page.getByTestId('deal-probability')).toHaveText('100%');

  await page.goto('/organizations');
  await page.getByRole('link', { name: 'Tidewell Health' }).click();
  await expect(timeline(page).first()).toContainText('Moved from Negotiation to Won');
});

test('edit, mark done and delete an activity', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('link', { name: 'Arjun Mehta' }).click();
  await logActivity(page, 'Note', 'Draft note', isoDate());
  const entry = timeline(page).filter({ hasText: 'Draft note' });
  await expect(entry).toContainText('Due today');

  await entry.getByRole('button', { name: 'Edit activity: Draft note' }).click();
  const panel = page.getByRole('dialog', { name: 'Edit activity' });
  await panel.getByLabel('Description').fill('Final note');
  await panel.getByRole('button', { name: 'Save activity' }).click();
  const edited = timeline(page).filter({ hasText: 'Final note' });
  await expect(edited).toBeVisible();

  await edited.getByRole('button', { name: 'Mark done: Final note' }).click();
  await expect(edited).toContainText('Done');
  await expect(edited.getByRole('button', { name: 'Mark not done: Final note' })).toBeVisible();

  await edited.getByRole('button', { name: 'Delete activity: Final note' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Delete this activity, "Final note"?');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete activity' }).click();
  await expect(timeline(page).filter({ hasText: 'Final note' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Arjun Mehta' })).toBeVisible();
  await expect(timeline(page).filter({ hasText: 'Final note' })).toHaveCount(0);
});

test('a blank description is refused with a message under the field', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('link', { name: 'Arjun Mehta' }).click();
  await page.getByRole('button', { name: 'Log activity' }).click();
  const panel = page.getByRole('dialog', { name: 'Log activity' });
  await panel.getByLabel('Description').fill('   ');
  await panel.getByRole('button', { name: 'Log activity' }).click();
  await expect(panel.getByText('Enter a description.')).toBeVisible();
});
