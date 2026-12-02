import { defineConfig } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Spare ports and a database of their own, so the tests never touch your data
// or clash with `npm run dev`.
export const API_PORT = Number(process.env.E2E_API_PORT ?? 8799);
export const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 5199);
process.env.ACCOUNTABLE_DB = join(tmpdir(), 'accountable-e2e', 'e2e.db');
process.env.NODE_ENV = 'test';

const env = {
  ACCOUNTABLE_DB: process.env.ACCOUNTABLE_DB,
  ACCOUNTABLE_API_PORT: String(API_PORT),
  ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
  NODE_ENV: 'test',
  ACCOUNTABLE_VITE_CACHE: 'node_modules/.vite-e2e',
};

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  // On CI, also write an HTML report that the workflow uploads when a run fails.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    channel: 'chrome',
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
    timezoneId: Intl.DateTimeFormat().resolvedOptions().timeZone,
  },
  webServer: [
    {
      command: `uv run python -m backend.app.seed && uv run uvicorn backend.app.main:app --host 127.0.0.1 --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'npm run dev --workspace frontend -- --bypass-lock',
      url: `http://127.0.0.1:${WEB_PORT}`,
      env,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
