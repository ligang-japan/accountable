import { formatMoney, formatPercent, formatShortMoney } from './money';

describe('formatMoney', () => {
  it('shows whole dollars with the currency', () => {
    expect(formatMoney(48000)).toBe('$48,000');
    expect(formatMoney(1234567)).toBe('$1,234,567');
    expect(formatMoney(0)).toBe('$0');
    expect(formatMoney(null)).toBe('$0');
  });
  it('rounds to whole dollars', () => {
    expect(formatMoney(4073.85)).toBe('$4,074');
    expect(formatMoney(18600.4)).toBe('$18,600');
  });
});

describe('formatShortMoney', () => {
  it('abbreviates thousands and millions', () => {
    expect(formatShortMoney(48000)).toBe('$48k');
    expect(formatShortMoney(186000)).toBe('$186k');
    expect(formatShortMoney(1200000)).toBe('$1.2M');
    expect(formatShortMoney(2000000)).toBe('$2M');
    expect(formatShortMoney(0)).toBe('$0');
    expect(formatShortMoney(950)).toBe('$950');
  });
  it('rounds sensibly', () => {
    expect(formatShortMoney(9500)).toBe('$9.5k');
    expect(formatShortMoney(72400)).toBe('$72.4k');
    expect(formatShortMoney(999700)).toBe('$1M');
  });
});

test('formatPercent', () => expect(formatPercent(74.6)).toBe('75%'));
