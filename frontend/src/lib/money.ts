/** Money in US dollars (concern 12): `$48,000` in full, `$48k` / `$1.2M` on chart axes. */

export function formatMoney(n: number | null | undefined): string {
  const value = Math.round(n ?? 0);
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(value).toLocaleString('en-US')}`;
}

export function formatShortMoney(n: number | null | undefined): string {
  const value = Math.round(n ?? 0);
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) {
    const k = abs / 1_000;
    // 999,700 would round to "$1000k"; show it as $1M instead.
    if (Math.round(k) >= 1000) return `${sign}$1M`;
    return `${sign}$${k >= 100 ? Math.round(k) : trim(k)}k`;
  }
  return `${sign}$${abs}`;
}

function trim(n: number): string {
  return (Math.round(n * 10) / 10).toString();
}

export function formatPercent(n: number): string {
  return `${Math.round(n)}%`;
}
