import Papa from 'papaparse';
import { subDays, subMonths, subWeeks, subYears } from 'date-fns';
import { addDays, planEndDate } from './dates';
import { normalizeIndianPhone } from './phone';
import type { ISODate, Plan } from './types';

export type ImportField =
  | 'name' | 'phone' | 'plan' | 'start_date' | 'end_date' | 'classes_left' | 'ignore';

export const MAX_IMPORT_ROWS = 1000;
export const MAX_IMPORT_CELL_CHARS = 500;
export const MAX_IMPORT_COLUMNS = 50;

/** Keeps only the mapped (non-ignored) columns, so unused columns never travel to the server. Row order is unchanged. */
export function projectToMapped(rows: string[][], mapping: ImportField[]): { rows: string[][]; mapping: ImportField[] } {
  const keep = mapping.map((m, i) => (m === 'ignore' ? -1 : i)).filter((i) => i >= 0);
  return { rows: rows.map((r) => keep.map((i) => r[i] ?? '')), mapping: keep.map((i) => mapping[i]) };
}

/** A plain-English reason the (already projected) data is too big to send, or null. */
export function importSizeError(rows: string[][], mapping: ImportField[]): string | null {
  if (rows.length > MAX_IMPORT_ROWS) return `That list has ${rows.length} rows. Please import at most ${MAX_IMPORT_ROWS} at a time.`;
  if (mapping.length > MAX_IMPORT_COLUMNS) return `Too many columns are matched (${mapping.length}). Set the ones you do not need to "Ignore".`;
  const bad = rows.findIndex((r) => r.some((c) => c.length > MAX_IMPORT_CELL_CHARS));
  if (bad >= 0) return `Row ${bad + 1} has a very long entry (over ${MAX_IMPORT_CELL_CHARS} characters). Please shorten it or set that column to "Ignore".`;
  return null;
}

/**
 * `rowNumbers[i]` is the owner's spreadsheet row (header = row 1) of `rows[i]`,
 * counted over every record in the file including blank ones we drop, so error
 * messages point at the row the owner sees in Excel/Sheets. `planImport`'s
 * `rowIndex` indexes `rows`; the UI maps it through `rowNumbers`.
 */
export function parseTable(text: string): { headers: string[]; rows: string[][]; rowNumbers: number[] } {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = firstLine.includes('\t') ? '\t' : ',';
  const result = Papa.parse<string[]>(text, { delimiter, skipEmptyLines: false });
  const all: { cells: string[]; no: number }[] = [];
  result.data.forEach((r, i) => {
    const cells = r.map((c) => (c ?? '').trim());
    if (cells.some((c) => c !== '')) all.push({ cells, no: i + 1 });
  });
  if (all.length === 0) return { headers: [], rows: [], rowNumbers: [] };
  const data = all.slice(1);
  return { headers: all[0].cells, rows: data.map((r) => r.cells), rowNumbers: data.map((r) => r.no) };
}

export function guessMapping(headers: string[]): ImportField[] {
  return headers.map((raw): ImportField => {
    const h = raw.trim().toLowerCase();
    if (/classes?\s*left|sessions?\s*left/.test(h)) return 'classes_left';
    if (/(^|\b)(end|expiry|expires?|valid\s*till|due)(\b|$)/.test(h)) return 'end_date';
    if (/(^|\b)(start|joined|joining|from)(\b|$)/.test(h)) return 'start_date';
    if (/phone|mobile|contact|number/.test(h)) return 'phone';
    if (/plan|package/.test(h)) return 'plan';
    if (/name|member/.test(h)) return 'name';
    return 'ignore';
  });
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function isoIfReal(y: number, m: number, d: number): ISODate | null {
  if (m < 1 || m > 12 || d < 1 || y < 1900 || y > 2200) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Day-first Indian dates. Never interprets 05/01/2027 as May. */
export function parseIndianDate(input: string): ISODate | null {
  const s = input.trim();
  if (!s) return null;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return isoIfReal(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/))) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return isoIfReal(y, +m[2], +m[1]);
  }
  if ((m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,9})[\s,-]+(\d{4}|\d{2})$/))) {
    const mi = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
    if (mi < 0) return null;
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return isoIfReal(y, mi + 1, +m[1]);
  }
  if (/^\d{5}$/.test(s)) {
    const n = +s;
    if (n < 20000 || n > 80000) return null;
    const dt = new Date(Date.UTC(1899, 11, 30) + n * 86_400_000);
    return isoIfReal(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  return null;
}

export interface ImportOptions {
  mapping: ImportField[];
  planMap: Record<string, string>;
  defaultPlanId: string | null;
  plans: Plan[];
  existingPhones: Set<string>;
  today: ISODate;
}

export interface ImportRowResult {
  rowIndex: number;
  ok: boolean;
  errors: string[];
  member?: { name: string; phoneE164: string };
  subscription?: { planId: string; startDate: ISODate; endDate: ISODate; classesUsed: number };
}

function subDuration(end: ISODate, plan: Plan): ISODate {
  const [y, m, d] = end.split('-').map(Number);
  const e = new Date(y, m - 1, d, 12);
  const v = plan.durationValue;
  const s =
    plan.durationUnit === 'day' ? subDays(e, v)
    : plan.durationUnit === 'week' ? subWeeks(e, v)
    : plan.durationUnit === 'month' ? subMonths(e, v)
    : subYears(e, v);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${s.getFullYear()}-${pad(s.getMonth() + 1)}-${pad(s.getDate())}`;
}

export function planImport(rows: string[][], o: ImportOptions): ImportRowResult[] {
  if (rows.length > MAX_IMPORT_ROWS) {
    return rows.map((_, rowIndex) => ({ rowIndex, ok: false, errors: ['Too many rows (max 1000)'] }));
  }
  const seen = new Set<string>(o.existingPhones);
  return rows.map((row, rowIndex): ImportRowResult => {
    const cell = (f: ImportField): string => {
      const i = o.mapping.indexOf(f);
      return i >= 0 ? (row[i] ?? '').trim() : '';
    };
    const errors: string[] = [];
    const name = cell('name');
    if (!name) errors.push('Name is missing');

    const phoneRaw = cell('phone');
    const phone = phoneRaw ? normalizeIndianPhone(phoneRaw) : null;
    if (!phone) errors.push('Phone number is not a valid Indian mobile');
    else if (seen.has(phone)) errors.push('Duplicate phone');

    const planCell = cell('plan');
    const mappedPlan = planCell && Object.hasOwn(o.planMap, planCell) ? o.planMap[planCell] : '';
    const planId = mappedPlan || o.defaultPlanId;
    const plan = planId ? o.plans.find((p) => p.id === planId) : undefined;
    if (planCell && !mappedPlan && !o.defaultPlanId) {
      errors.push(`Plan not matched: ${planCell}`);
    }

    const startRaw = cell('start_date');
    const endRaw = cell('end_date');
    let start = startRaw ? parseIndianDate(startRaw) : null;
    let end = endRaw ? parseIndianDate(endRaw) : null;
    if (startRaw && !start) errors.push(`Unknown date: ${startRaw}`);
    if (endRaw && !end) errors.push(`Unknown date: ${endRaw}`);
    if (start && end && end < start) errors.push('End date is before start date');

    const leftRaw = cell('classes_left');
    let classesUsed = 0;
    let wantsSub = Boolean(start || end);
    if (leftRaw) {
      if (!plan || plan.kind !== 'class_pack' || plan.classCount === null) {
        errors.push('Classes left only applies to a class pack plan');
      } else {
        const left = /^-?\d+$/.test(leftRaw) ? Number(leftRaw) : NaN;
        if (Number.isNaN(left)) errors.push(`Classes left is not a number: ${leftRaw}`);
        else if (left === 0) errors.push('Pack already used up — leave classes left empty or renew after import');
        else if (left < 0 || left > plan.classCount) errors.push(`Classes left must be between 1 and ${plan.classCount}`);
        else classesUsed = plan.classCount - left;
        wantsSub = true;
      }
    }
    if (wantsSub && !plan && !errors.some((e) => e.startsWith('Plan not matched'))) {
      errors.push('Dates given but no plan chosen');
    }

    if (errors.length > 0 || !phone) return { rowIndex, ok: false, errors };
    seen.add(phone); // only rows that end up ok claim their phone
    const member = { name, phoneE164: phone };
    if (!plan || !wantsSub) return { rowIndex, ok: true, errors, member };

    if (end && !start) start = subDuration(addDays(end, 1), plan);
    if (!start) start = o.today;
    if (!end) end = planEndDate(start, plan.durationValue, plan.durationUnit);
    return {
      rowIndex, ok: true, errors, member,
      subscription: { planId: plan.id, startDate: start, endDate: end, classesUsed },
    };
  });
}
