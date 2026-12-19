import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

/** Normalise messy Indian mobile input to E.164, or null if not a valid mobile. */
export function normalizeIndianPhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const parsed = parsePhoneNumberFromString(trimmed, 'IN');
  if (!parsed || !parsed.isValid()) return null;
  const type = parsed.getType();
  if (type !== 'MOBILE' && type !== 'FIXED_LINE_OR_MOBILE') return null;
  return parsed.number;
}

/** WhatsApp link number: E.164 digits without the leading '+'. */
export function waNumber(e164: string): string {
  return e164.replace(/\D/g, '');
}
