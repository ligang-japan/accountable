/** TanStack Query hooks. After any change, every query is refreshed so each screen shows fresh figures (R8.8). */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  Activity,
  Contact,
  ContactImpact,
  Dashboard,
  Deal,
  DealImpact,
  FollowUps,
  Organization,
  OrganizationImpact,
} from './types';

export const keys = {
  organizations: ['organizations'] as const,
  organization: (id: number) => ['organizations', id] as const,
  contacts: ['contacts'] as const,
  contact: (id: number) => ['contacts', id] as const,
  deals: ['deals'] as const,
  deal: (id: number) => ['deals', id] as const,
  timeline: (kind: TimelineKind, id: number) => ['timeline', kind, id] as const,
  followUps: ['follow-ups'] as const,
  dashboard: ['dashboard'] as const,
};

export type TimelineKind = 'organizations' | 'contacts' | 'deals';

export const useOrganizations = () =>
  useQuery({ queryKey: keys.organizations, queryFn: () => api<Organization[]>('GET', '/organizations') });
export const useOrganization = (id: number) =>
  useQuery({ queryKey: keys.organization(id), queryFn: () => api<Organization>('GET', `/organizations/${id}`) });
export const useContacts = () =>
  useQuery({ queryKey: keys.contacts, queryFn: () => api<Contact[]>('GET', '/contacts') });
export const useContact = (id: number) =>
  useQuery({ queryKey: keys.contact(id), queryFn: () => api<Contact>('GET', `/contacts/${id}`) });
export const useDeals = () => useQuery({ queryKey: keys.deals, queryFn: () => api<Deal[]>('GET', '/deals') });
export const useDeal = (id: number) =>
  useQuery({ queryKey: keys.deal(id), queryFn: () => api<Deal>('GET', `/deals/${id}`) });
export const useTimeline = (kind: TimelineKind, id: number) =>
  useQuery({ queryKey: keys.timeline(kind, id), queryFn: () => api<Activity[]>('GET', `/${kind}/${id}/timeline`) });
export const useFollowUps = () =>
  useQuery({ queryKey: keys.followUps, queryFn: () => api<FollowUps>('GET', '/follow-ups') });
export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: () => api<Dashboard>('GET', '/dashboard'), staleTime: 0 });

export type ImpactKind = 'organizations' | 'contacts' | 'deals';
export type Impact = OrganizationImpact | ContactImpact | DealImpact;
export const fetchImpact = (kind: ImpactKind, id: number) => api<Impact>('GET', `/${kind}/${id}/delete-impact`);

/**
 * Refresh everything after a change: lists, records, timelines, dashboard and
 * follow-ups. A delete dialog's counts are left alone: its record may be gone.
 */
const refreshable = { predicate: (q: { queryKey: readonly unknown[] }) => q.queryKey[0] !== 'delete-impact' };

export function useRefreshAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries(refreshable);
}

type Kind = 'organizations' | 'contacts' | 'deals' | 'activities';

export function useSave<T>(kind: Kind) {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: Record<string, unknown> }) =>
      id ? api<T>('PATCH', `/${kind}/${id}`, body) : api<T>('POST', `/${kind}`, body),
    onSuccess: () => refresh(),
  });
}

export function useDelete(kind: Kind) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `/${kind}/${id}`),
    onSuccess: (_data, id) => {
      // The deleted record's own queries are never refetched: its page may still be on
      // screen while the navigation away finishes, and a refetch would 404. They are
      // dropped now if no page uses them, or left to be collected once it unmounts.
      const own = (key: readonly unknown[]) =>
        (key[0] === kind && key[1] === id) || (key[0] === 'timeline' && key[1] === kind && key[2] === id);
      qc.removeQueries({ predicate: (q) => own(q.queryKey) && !q.isActive() });
      return qc.invalidateQueries({ predicate: (q) => refreshable.predicate(q) && !own(q.queryKey) });
    },
  });
}

export function useMarkDone() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) => api<Activity>('PATCH', `/activities/${id}`, { done }),
    onSuccess: () => refresh(),
  });
}
