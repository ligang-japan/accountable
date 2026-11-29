import { format } from 'date-fns';

/** "2026-11" → "Nov", or "November 2026" in full. */
export function monthLabel(key: string, full = false): string {
  const [y, m] = key.split('-').map(Number);
  return format(new Date(y, m - 1, 1), full ? 'MMMM yyyy' : 'MMM');
}
