/**
 * Money formatting. Server sends `amountMinor` as a string of kobo. We parse,
 * divide by 100, and render with Intl. Always NGN at launch (see D-002).
 */
export function formatNaira(amountMinor: string | number | bigint, opts: { showDecimals?: boolean } = {}): string {
  const kobo = typeof amountMinor === 'bigint' ? Number(amountMinor) : Number(amountMinor);
  const naira = kobo / 100;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: opts.showDecimals ? 2 : 0,
    maximumFractionDigits: opts.showDecimals ? 2 : 0,
  }).format(naira);
}

/** Sum kobo strings/numbers safely. Returns kobo as number. */
export function sumMinor(...values: (string | number)[]): number {
  return values.reduce<number>((acc, v) => acc + Number(v), 0);
}

/** Human date — "Sat, 28 Jun 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('en-NG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

/** Capitalize first letter — for state badges, event types, etc. */
export function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/[_-]/g, ' ');
}
