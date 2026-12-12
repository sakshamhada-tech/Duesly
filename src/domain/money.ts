/** Format integer paise as ₹ with Indian digit grouping; paise shown only when non-zero. */
export function formatINR(paise: number): string {
  const negative = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const s = String(rupees);
  const grouped =
    s.length > 3 ? s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3) : s;
  const frac = rem === 0 ? '' : '.' + String(rem).padStart(2, '0');
  return `${negative ? '-' : ''}₹${grouped}${frac}`;
}

/** Parse a rupee amount like "1,500" or "1500.5" into integer paise. Null if invalid or negative. */
export function parseRupeesToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, '');
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!m) return null;
  const paise = Number(m[1]) * 100 + (m[2] ? Number(m[2].padEnd(2, '0')) : 0);
  return Number.isSafeInteger(paise) ? paise : null;
}
