/** What a delete will do to linked records, in words (R4.1). */
import type { ContactImpact, DealImpact, OrganizationImpact } from '../api/types';
import { plural } from './stages';

export function organizationMessage(i: OrganizationImpact): string {
  if (!i.contacts && !i.deals) return `Delete ${i.name}? It has no contacts or deals.`;
  const parts = [i.contacts && plural(i.contacts, 'contact'), i.deals && plural(i.deals, 'deal')].filter(Boolean);
  return `Delete ${i.name}? Its ${parts.join(' and ')} will be kept and left with no organization.`;
}

export function contactMessage(i: ContactImpact): string {
  const parts: string[] = [];
  if (i.deals) parts.push(`Their ${plural(i.deals, 'deal')} will be kept and left with no main contact.`);
  if (i.activities)
    parts.push(`${cap(plural(i.activities, 'activity', 'activities'))} logged on them will be deleted.`);
  if (!parts.length) parts.push('They have no deals or activities.');
  return `Delete ${i.name}? ${parts.join(' ')}`;
}

export function dealMessage(i: DealImpact): string {
  const parts = [
    i.activities && plural(i.activities, 'activity', 'activities'),
    i.stage_changes && plural(i.stage_changes, 'stage change'),
  ].filter(Boolean);
  if (!parts.length) return `Delete ${i.name}? It has no activities.`;
  return `Delete ${i.name}? Its ${parts.join(' and ')} will be deleted too.`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
