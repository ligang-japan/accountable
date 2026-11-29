import { spawn } from 'node:child_process';
import { expect, nav, reseed, row, test } from './fixtures';

/** SC2, R1.4–R1.5: changes survive a restart; the seed command brings the sample data back. */

const RESTART_PORT = 8797;

async function startBackend() {
  const proc = spawn('uv', ['run', 'uvicorn', 'backend.app.main:app', '--host', '127.0.0.1', '--port', String(RESTART_PORT)], {
    env: process.env,
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${RESTART_PORT}/api/health`)).ok) return proc;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  proc.kill();
  throw new Error('The restarted backend did not start.');
}

test('a change is still there after a reload and after the backend restarts', async ({ page }) => {
  await page.goto('/');
  await nav(page, 'Organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  const panel = page.getByRole('dialog', { name: 'Add organization' });
  await panel.getByLabel('Name').fill('Persisted Co');
  await panel.getByRole('button', { name: 'Add organization' }).click();
  await expect(row(page, 'Persisted Co')).toBeVisible();
  await page.reload();
  await expect(row(page, 'Persisted Co')).toBeVisible();

  // A fresh backend process reads the same database file.
  const backend = await startBackend();
  try {
    const names = ((await (await fetch(`http://127.0.0.1:${RESTART_PORT}/api/organizations`)).json()) as { name: string }[]).map((o) => o.name);
    expect(names).toContain('Persisted Co');
  } finally {
    backend.kill();
  }
});

test('the seed command brings back the sample data, while the app runs', async ({ page }) => {
  await page.goto('/organizations');
  await expect(row(page, 'Persisted Co')).toBeVisible();
  reseed();
  await page.reload();
  await expect(row(page, 'Persisted Co')).toHaveCount(0);
  await expect(page.locator('table.data tbody tr')).toHaveCount(15);
});
