/** Stage order, colors and usual probabilities (R3.1, concern 1). */

export const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] as const;
export type Stage = (typeof STAGES)[number];
export const OPEN_STAGES: Stage[] = ['New', 'Qualified', 'Proposal', 'Negotiation'];
export const CLOSED_STAGES: Stage[] = ['Won', 'Lost'];
export const FUNNEL_STAGES: Stage[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'];

export const USUAL_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

/** CSS colors (token references) for bars and dots; soft for tag backgrounds; text for words on soft or panel backgrounds. */
export const STAGE_COLOR: Record<Stage, { fill: string; soft: string; text: string }> = {
  New: { fill: 'var(--sea-green)', soft: 'var(--sea-green-soft)', text: 'var(--sea-green-text)' },
  Qualified: { fill: 'var(--marigold)', soft: 'var(--marigold-soft)', text: 'var(--marigold-text)' },
  Proposal: { fill: 'var(--coral)', soft: 'var(--coral-soft)', text: 'var(--coral-text)' },
  Negotiation: { fill: 'var(--cerulean)', soft: 'var(--cerulean-soft)', text: 'var(--cerulean-text)' },
  Won: { fill: 'var(--won)', soft: 'var(--won-soft)', text: 'var(--won-text)' },
  Lost: { fill: 'var(--neutral)', soft: 'var(--neutral-soft)', text: 'var(--lost-text)' },
};

export const isOpen = (stage: string) => (OPEN_STAGES as string[]).includes(stage);

export const CONTACT_STATUSES = ['Lead', 'Qualified', 'Customer'] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];
export const STATUS_COLOR: Record<ContactStatus, { fill: string; soft: string; text: string }> = {
  Lead: { fill: 'var(--cerulean)', soft: 'var(--cerulean-soft)', text: 'var(--cerulean-text)' },
  Qualified: { fill: 'var(--marigold)', soft: 'var(--marigold-soft)', text: 'var(--marigold-text)' },
  Customer: { fill: 'var(--sea-green)', soft: 'var(--sea-green-soft)', text: 'var(--sea-green-text)' },
};

export const ACTIVITY_TYPES = ['Note', 'Call', 'Email'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export function plural(n: number, one: string, many = one + 's'): string {
  return `${n} ${n === 1 ? one : many}`;
}
