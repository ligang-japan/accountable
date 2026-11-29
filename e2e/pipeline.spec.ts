import { cards, column, columnIds, dollars, drag, expect, test } from './fixtures';

/** SC4: the pipeline board. */

test.beforeEach(async ({ page }) => {
  await page.goto('/pipeline');
  await expect(cards(page, 'New').first()).toBeVisible();
});

test('dragging a card to another column changes its stage and probability', async ({ page }) => {
  const card = cards(page, 'New').first();
  const id = await card.getAttribute('data-deal-id');
  const name = (await card.locator('.cname').textContent())!;
  await drag(page, card, cards(page, 'Proposal').nth(1), 'top');
  await expect(column(page, 'Proposal').locator(`[data-deal-id="${id}"]`)).toBeVisible();
  await expect(column(page, 'Proposal').locator(`[data-deal-id="${id}"]`)).toContainText('50%');

  // The deals list shows both
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Deals' }).click();
  await page.getByRole('searchbox', { name: 'Search deals' }).fill(name);
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toContainText('Proposal');
  await expect(row).toContainText('50%');
});

test('a card dropped in the middle of its own column stays there after a refresh', async ({ page }) => {
  const before = await columnIds(page, 'New');
  expect(before.length).toBeGreaterThanOrEqual(4);
  const moving = before[0];
  // Drop the top card onto the 3rd card: it takes that place, between the 3rd and 4th.
  await drag(page, cards(page, 'New').first(), cards(page, 'New').nth(2));
  const expected = [before[1], before[2], moving, before[3], ...before.slice(4)];
  await expect.poll(() => columnIds(page, 'New')).toEqual(expected);
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect.poll(() => columnIds(page, 'New')).toEqual(expected);
});

test('a card dropped at the top of its own column stays there after a refresh', async ({ page }) => {
  const before = await columnIds(page, 'Qualified');
  const moving = before[before.length - 1];
  await drag(page, cards(page, 'Qualified').last(), cards(page, 'Qualified').first(), 'top');
  const expected = [moving, ...before.slice(0, -1)];
  await expect.poll(() => columnIds(page, 'Qualified')).toEqual(expected);
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect.poll(() => columnIds(page, 'Qualified')).toEqual(expected);
});

test('board and column totals change as soon as a card moves', async ({ page }) => {
  // Block the save so only the instant, in-browser update can change the figures.
  let release: () => void = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.route('**/api/deals/*/move', async (route) => {
    await held;
    await route.continue();
  });
  const openValue = dollars(await page.getByTestId('board-open-value').textContent());
  const openCount = Number(await page.getByTestId('board-open-count').textContent());
  const negotiationValue = dollars(await column(page, 'Negotiation').getByTestId('column-value').textContent());
  const card = cards(page, 'Negotiation').last();
  const value = dollars(await card.locator('.cval').textContent());

  await drag(page, card, column(page, 'Won').locator('.drop-area'));
  await expect(page.getByTestId('board-open-value')).toHaveText(`$${(openValue - value).toLocaleString('en-US')}`);
  await expect(page.getByTestId('board-open-count')).toHaveText(String(openCount - 1));
  await expect(column(page, 'Negotiation').getByTestId('column-value')).toHaveText(
    `$${(negotiationValue - value).toLocaleString('en-US')}`,
  );
  release();
  await page.waitForLoadState('networkidle');
});

test('"+" in a column adds a deal at that stage', async ({ page }) => {
  await column(page, 'Negotiation').getByRole('button', { name: 'Add deal' }).click();
  const panel = page.getByRole('dialog', { name: 'Add deal' });
  await expect(panel.getByLabel('Stage')).toHaveValue('Negotiation');
  await expect(panel.getByLabel('Probability (%)')).toHaveValue('75');
  await panel.getByLabel('Name', { exact: true }).fill('Kestrel – Yard cameras');
  await panel.getByRole('combobox', { name: 'Organization' }).click();
  await panel.getByRole('option', { name: 'Kestrel Logistics' }).click();
  await panel.getByLabel('Value (USD)').fill('42000');
  await panel.getByRole('button', { name: 'Add deal' }).click();
  await expect(panel).toBeHidden();
  await expect(cards(page, 'Negotiation').first()).toContainText('Yard cameras');
});

test('late cards are tinted and tagged', async ({ page }) => {
  const late = page.locator('[data-testid="deal-card"].late');
  await expect(late).toHaveCount(4);
  await expect(late.first()).toContainText('Late');
  await expect(late.first()).toHaveCSS('background-color', 'rgb(253, 227, 233)');
  await expect(page.getByTestId('board-late')).toHaveText('4');
});

test('Won and Lost show their 5 most recent deals, and Show all expands them', async ({ page }) => {
  await expect(cards(page, 'Won')).toHaveCount(5);
  await expect(column(page, 'Won').getByText('Drop a deal here to mark it won')).toBeVisible();
  await column(page, 'Won').getByRole('button', { name: /Show all \d+/ }).click();
  await expect.poll(() => cards(page, 'Won').count()).toBeGreaterThan(5);
  await expect(cards(page, 'Lost')).toHaveCount(5);
  await column(page, 'Lost').getByRole('button', { name: 'Show all 6' }).click();
  await expect(cards(page, 'Lost')).toHaveCount(6);
});

test('a card can be moved with the keyboard', async ({ page }) => {
  const card = cards(page, 'Qualified').first();
  const id = await card.getAttribute('data-deal-id');
  // Wait for each announcement, as a keyboard user hears it.
  const live = page.locator('[id^="DndLiveRegion"]');
  await card.focus();
  await page.keyboard.press('Space');
  await expect(live).toContainText('over the Qualified column');
  await page.keyboard.press('ArrowRight');
  await expect(live).toContainText('over the Proposal column');
  await page.keyboard.press('Space');
  await expect(live).toContainText('was dropped in the Proposal column');
  await expect(column(page, 'Proposal').locator(`[data-deal-id="${id}"]`)).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(column(page, 'Proposal').locator(`[data-deal-id="${id}"]`)).toBeVisible();
});

test('clicking a card opens the deal', async ({ page }) => {
  const card = cards(page, 'Proposal').first();
  const id = await card.getAttribute('data-deal-id');
  await card.click();
  await expect(page).toHaveURL(new RegExp(`/deals/${id}$`));
});

test.describe('when saving fails', () => {
  test.use({ expectedConsoleErrors: [/status of 500/] });

  test('the card goes back and a message says the move was not saved', async ({ page }) => {
    await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, body: '{"detail":"boom"}' }));
    const card = cards(page, 'New').first();
    const id = await card.getAttribute('data-deal-id');
    const before = await columnIds(page, 'New');
    await drag(page, card, cards(page, 'Proposal').first(), 'top');
    await expect(page.getByText('The move wasn’t saved, so the deal is back where it was. Try again.')).toBeVisible();
    await expect.poll(() => columnIds(page, 'New')).toEqual(before);
    await expect(column(page, 'Proposal').locator(`[data-deal-id="${id}"]`)).toHaveCount(0);
  });
});
