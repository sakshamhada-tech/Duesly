import { addDays as fnsAddDays, addMonths, addWeeks, addYears, format } from 'date-fns';
import { TZDate } from '@date-fns/tz';
import type { DurationUnit, ISODate } from './types';

// ISODate <-> Date without any timezone shift: the Date is built from y/m/d parts
// at local noon (never midnight, which may not exist on DST-transition days) and
// read back with local getters, so the machine timezone cannot change the result.
function parse(d: ISODate): Date {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day, 12);
}

function fmt(date: Date): ISODate {
  return format(date, 'yyyy-MM-dd');
}

/** Today's calendar date in Asia/Kolkata. */
export function todayIST(now: Date = new Date()): ISODate {
  return format(new TZDate(now, 'Asia/Kolkata'), 'yyyy-MM-dd');
}

export function addDays(d: ISODate, n: number): ISODate {
  return fmt(fnsAddDays(parse(d), n));
}

/** Inclusive end date of a plan starting on `start`: start + duration - 1 day. */
export function planEndDate(start: ISODate, value: number, unit: DurationUnit): ISODate {
  const s = parse(start);
  const advanced =
    unit === 'day' ? fnsAddDays(s, value)
    : unit === 'week' ? addWeeks(s, value)
    : unit === 'month' ? addMonths(s, value)
    : addYears(s, value);
  return fmt(fnsAddDays(advanced, -1));
}

/** Whole days from `from` to `to` (to − from). */
export function daysBetween(from: ISODate, to: ISODate): number {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

/** e.g. "05 Dec 2026"; in Hindi "05 दिस॰ 2026", in Kannada "05 ಡಿಸೆಂ 2026" (always day, month, year). `locale` is "en" | "hi" | "kn". */
export function formatDateIN(d: ISODate, locale: string = 'en'): string {
  if (locale === 'en') return format(parse(d), 'dd MMM yyyy');
  let f = dateFormats.get(locale);
  if (!f) dateFormats.set(locale, (f = new Intl.DateTimeFormat(`${locale}-IN`, { day: '2-digit', month: 'short', year: 'numeric' })));
  const part = (type: string) => f.formatToParts(parse(d)).find((p) => p.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} ${part('year')}`;
}
