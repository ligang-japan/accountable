import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import type { Contact, Dashboard, Deal, FollowUps, Organization } from './api/types';
import App from './App';
import { ToastProvider } from './components/Toast';
import fixtures from './test-fixtures/api.json';

export function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Answer fetch calls from a map of "/api/path" → JSON body. */
export function mockApi(routes: Record<string, unknown>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    void _init;
    const url = typeof input === 'string' ? input : input.toString();
    const path = url.split('?')[0];
    if (!(path in routes)) return new Response(JSON.stringify({ detail: 'Not found' }), { status: 404 });
    return new Response(JSON.stringify(routes[path]), { status: 200, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Responses captured from the seeded backend, keyed by "/api/path" without the prefix. */
export const apiFixtures = fixtures as unknown as Fixtures;

interface Fixtures {
  '/organizations': Organization[];
  '/contacts': Contact[];
  '/deals': Deal[];
  '/follow-ups': FollowUps;
  '/dashboard': Dashboard;
  '/organizations/9': Organization;
  '/contacts/9': Contact;
  '/deals/4': Deal;
  [path: string]: unknown;
}

export interface ApiCall {
  method: string;
  path: string;
  body: unknown;
}

/**
 * A stand-in for the backend: GETs answer from the captured fixtures (or `overrides`),
 * changes answer with the record sent, and every call is recorded in `calls`.
 */
export function fakeApi(overrides: Record<string, unknown> = {}) {
  const calls: ApiCall[] = [];
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const path = String(input)
      .replace(/^\/api/, '')
      .split('?')[0];
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const answer = path in overrides ? overrides[path] : (apiFixtures as Record<string, unknown>)[path];
    if (answer instanceof Response) return answer;
    if (method === 'DELETE') return new Response(null, { status: 204 });
    if (method !== 'GET') return json({ id: 999, ...(body as object) });
    return answer === undefined ? json({ detail: 'Not found' }, 404) : json(answer);
  });
  vi.stubGlobal('fetch', fetchMock);
  return calls;
}

/** Render the whole app at a path, as a person would open it. */
export function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
