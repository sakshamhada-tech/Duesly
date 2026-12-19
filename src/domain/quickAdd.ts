import type { ImportField } from './importer';
import type { ISODate } from './types';

/** One row of the Quick add grid. `planId` is '' for "no plan"; `lastPaid` is '' when unknown. */
export type QuickRow = { name: string; phone: string; planId: string; lastPaid: ISODate };

export const QUICK_MAPPING: ImportField[] = ['name', 'phone', 'plan', 'start_date'];

export function isBlankRow(r: QuickRow): boolean {
  return !r.name.trim() && !r.phone.trim();
}

/**
 * The grid as importer input: the last payment date is the plan's start, so the end date is
 * one plan-length later, and class packs start with no classes used. Blank rows are dropped.
 */
export function toImportInput(rows: QuickRow[]): {
  rows: string[][];
  mapping: ImportField[];
  planMap: Record<string, string>;
  defaultPlanId: null;
} {
  const kept = rows.filter((r) => !isBlankRow(r));
  const planMap: Record<string, string> = {};
  for (const r of kept) if (r.planId) planMap[r.planId] = r.planId;
  return {
    rows: kept.map((r) => [r.name.trim(), r.phone.trim(), r.planId, r.lastPaid]),
    mapping: QUICK_MAPPING,
    planMap,
    defaultPlanId: null,
  };
}
