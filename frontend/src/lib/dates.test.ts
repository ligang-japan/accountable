import {
  followUpLabel,
  followUpState,
  formatDate,
  formatShortDate,
  formatWhen,
  formatWhenParts,
  todayISO,
} from './dates';

const NOW = new Date(2026, 10, 18, 15, 30); // 18 Nov 2026, 15:30 local

describe('formatWhen', () => {
  it('says Today with the time', () => expect(formatWhen('2026-11-18T14:20:00', NOW)).toBe('Today 14:20'));
  it('says Yesterday', () => expect(formatWhen('2026-11-17T09:05:00', NOW)).toBe('Yesterday 09:05'));
  it('gives the date for older entries', () => expect(formatWhen('2026-03-03T10:00:00', NOW)).toBe('3 Mar 2026'));
  it('handles just after midnight in local time', () =>
    expect(formatWhen('2026-11-18T00:01:00', NOW)).toBe('Today 00:01'));
  it('splits into parts for compact timelines', () => {
    expect(formatWhenParts('2026-11-18T10:42:00', NOW)).toEqual(['Today', '10:42']);
    expect(formatWhenParts('2026-11-12T14:02:00', NOW)).toEqual(['12 Nov', '14:02']);
  });
});

describe('dates', () => {
  it('formats plain dates', () => {
    expect(formatDate('2026-03-03')).toBe('3 Mar 2026');
    expect(formatDate(null)).toBe('');
  });
  it('formats short dates', () => {
    expect(formatShortDate('2026-11-24', NOW)).toBe('24 Nov');
    expect(formatShortDate('2027-03-20', NOW)).toBe('20 Mar 2027');
  });
  it('gives today in local time', () => expect(todayISO(NOW)).toBe('2026-11-18'));
});

describe('follow-up state', () => {
  it('is overdue before today', () => expect(followUpState('2026-11-17', false, NOW)).toBe('overdue'));
  it('is due today', () => expect(followUpState('2026-11-18', false, NOW)).toBe('today'));
  it('is due later', () => expect(followUpState('2026-11-19', false, NOW)).toBe('due'));
  it('is done when done, whatever the date', () => expect(followUpState('2026-11-01', true, NOW)).toBe('done'));
  it('labels each state', () => {
    expect(followUpLabel('2026-11-18', false, NOW)).toBe('Due today');
    expect(followUpLabel('2026-11-12', false, NOW)).toBe('Overdue, 12 Nov');
    expect(followUpLabel('2026-11-30', false, NOW)).toBe('Due 30 Nov');
    expect(followUpLabel('2026-11-12', true, NOW)).toBe('Done, 12 Nov');
  });
});
