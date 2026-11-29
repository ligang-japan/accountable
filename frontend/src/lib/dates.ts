/** Local dates and times (concern 11). API dates are "YYYY-MM-DD"; times "YYYY-MM-DDTHH:mm:ss". */
import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';

/** "3 Mar 2026" */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const d = parseISO(value);
  return isValid(d) ? format(d, 'd MMM yyyy') : '';
}

/** "24 Nov", or "3 Mar 2027" when not this year. */
export function formatShortDate(value: string | null | undefined, now: Date = new Date()): string {
  if (!value) return '';
  const d = parseISO(value);
  if (!isValid(d)) return '';
  return d.getFullYear() === now.getFullYear() ? format(d, 'd MMM') : format(d, 'd MMM yyyy');
}

/** "Today 14:20", "Yesterday 16:30" or "3 Mar 2026". */
export function formatWhen(value: string, now: Date = new Date()): string {
  const d = parseISO(value);
  if (!isValid(d)) return '';
  const days = differenceInCalendarDays(now, d);
  if (days === 0) return `Today ${format(d, 'HH:mm')}`;
  if (days === 1) return `Yesterday ${format(d, 'HH:mm')}`;
  return format(d, 'd MMM yyyy');
}

/** Two lines for compact timelines: ["Today", "10:42"] or ["24 Nov", "14:02"]. */
export function formatWhenParts(value: string, now: Date = new Date()): [string, string] {
  const d = parseISO(value);
  if (!isValid(d)) return ['', ''];
  const days = differenceInCalendarDays(now, d);
  const day = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : formatShortDate(value.slice(0, 10), now);
  return [day, format(d, 'HH:mm')];
}

export type FollowUpState = 'done' | 'overdue' | 'today' | 'due';

export function followUpState(date: string, done: boolean, now: Date = new Date()): FollowUpState {
  if (done) return 'done';
  const days = differenceInCalendarDays(parseISO(date), now);
  if (days < 0) return 'overdue';
  if (days === 0) return 'today';
  return 'due';
}

/** Label for a follow-up: "Due today", "Overdue, 24 Nov", "Due 30 Nov", "Done, 12 Nov". */
export function followUpLabel(date: string, done: boolean, now: Date = new Date()): string {
  const state = followUpState(date, done, now);
  if (state === 'done') return `Done, ${formatShortDate(date, now)}`;
  if (state === 'today') return 'Due today';
  if (state === 'overdue') return `Overdue, ${formatShortDate(date, now)}`;
  return `Due ${formatShortDate(date, now)}`;
}

/** Today's date as "YYYY-MM-DD" in local time. */
export function todayISO(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}

/** A value for <input type="datetime-local">. */
export function toLocalInput(value: string | Date = new Date()): string {
  const d = typeof value === 'string' ? parseISO(value) : value;
  return format(d, "yyyy-MM-dd'T'HH:mm");
}
