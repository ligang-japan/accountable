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

/** Fill for bars and dots; soft for tag backgrounds; text for words on light backgrounds. */
export const STAGE_COLOR: Record<Stage, { fill: string; soft: string; text: string }> = {
  New: { fill: '#06D6A0', soft: '#DDF8EF', text: '#037A5C' },
  Qualified: { fill: '#FFC145', soft: '#FFF2D6', text: '#946200' },
  Proposal: { fill: '#F78C6B', soft: '#FDE6DE', text: '#B4471F' },
  Negotiation: { fill: '#118AB2', soft: '#DCEEF4', text: '#0B6E8F' },
  Won: { fill: '#073B4C', soft: '#DCE4E7', text: '#073B4C' },
  Lost: { fill: '#8FA3AA', soft: '#E4EAEC', text: '#53666D' },
};

export const isOpen = (stage: string) => (OPEN_STAGES as string[]).includes(stage);

export const CONTACT_STATUSES = ['Lead', 'Qualified', 'Customer'] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];
export const STATUS_COLOR: Record<ContactStatus, { fill: string; soft: string; text: string }> = {
  Lead: { fill: '#118AB2', soft: '#DCEEF4', text: '#0B6E8F' },
  Qualified: { fill: '#FFC145', soft: '#FFF2D6', text: '#946200' },
  Customer: { fill: '#06D6A0', soft: '#DDF8EF', text: '#037A5C' },
};

export const ACTIVITY_TYPES = ['Note', 'Call', 'Email'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export function plural(n: number, one: string, many = one + 's'): string {
  return `${n} ${n === 1 ? one : many}`;
}
