/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Ports come from the environment so the end-to-end tests can use spare ones.
const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8000';
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? '5173');

export default defineConfig({
  plugins: [react()],
  // The end-to-end tests run a second dev server beside `npm run dev`, with a cache of its own.
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE ?? 'node_modules/.vite',
  server: {
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    css: false,
    globals: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test-setup.ts', 'src/test-utils.tsx'],
      reporter: ['text-summary', 'text'],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
