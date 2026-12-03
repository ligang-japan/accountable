import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RecordState } from '../pages/RecordParts';
import { fakeApi } from '../test-utils';
import { ApiError } from './client';
import { useContact, useDelete, useDeals, useTimeline } from './hooks';

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

const gets = (calls: { method: string; path: string }[], path: string) =>
  calls.filter((c) => c.method === 'GET' && c.path === path).length;

describe('useDelete', () => {
  it('never refetches a deleted record its page still shows, but refreshes the rest', async () => {
    const calls = fakeApi();
    const { client, wrapper } = setup();
    // The record page, still mounted while the navigation away from it finishes.
    const page = renderHook(
      () => ({ contact: useContact(9), timeline: useTimeline('contacts', 9), deals: useDeals() }),
      { wrapper },
    );
    await waitFor(() => expect(page.result.current.contact.data).toBeDefined());
    await waitFor(() => expect(page.result.current.deals.data).toBeDefined());
    const remove = renderHook(() => useDelete('contacts'), { wrapper });

    await act(() => remove.result.current.mutateAsync(9));
    page.rerender();

    expect(gets(calls, '/contacts/9')).toBe(1);
    expect(gets(calls, '/contacts/9/timeline')).toBe(1);
    expect(gets(calls, '/deals')).toBe(2);
    expect(page.result.current.contact.isError).toBe(false);

    // Once the page is gone, its queries go too.
    page.unmount();
    await act(() => remove.result.current.mutateAsync(9));
    expect(client.getQueryCache().find({ queryKey: ['contacts', 9] })).toBeUndefined();
  });
});

describe('RecordState', () => {
  it('says the record doesn’t exist on a 404, even with an older copy cached', () => {
    const query = { data: { name: 'Old copy' }, error: new ApiError(404, 'Not found'), isError: true };
    render(
      <MemoryRouter>
        <RecordState query={query as never} noun="contact" listTo="/contacts">
          {(c: { name: string }) => <p>{c.name}</p>}
        </RecordState>
      </MemoryRouter>,
    );
    expect(screen.getByText("This contact doesn't exist. It may have been deleted.")).toBeInTheDocument();
    expect(screen.queryByText('Old copy')).not.toBeInTheDocument();
  });
});
