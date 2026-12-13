import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireBusiness } from "@/data/business";
import { listPlans } from "@/data/plans";
import { todayIST } from "@/domain/dates";
import { MAX_IMPORT_ROWS, planImport, type ImportField, type ImportProblem, type ImportRowResult } from "@/domain/importer";
import { getT } from "@/i18n/server";

/** Every phone already on file for this business, archived members included (phone is unique per business). */
export async function listExistingPhones(): Promise<string[]> {
  const supabase = await createServerSupabase();
  const rows = await fetchAllPages<{ phone_e164: string | null }>((from, to) =>
    supabase.from("members").select("phone_e164").order("id", { ascending: true }).range(from, to),
  );
  return rows.flatMap((r) => (r.phone_e164 ? [r.phone_e164] : []));
}

export type ImportInput = {
  rows: string[][];
  mapping: ImportField[];
  planMap: Record<string, string>;
  defaultPlanId: string | null;
};

export type ImportOutcome =
  | { ok: true; created: number; skipped: number; failures: { rowIndex: number; errors: ImportProblem[] }[] }
  | { ok: false; error: string };

/**
 * Re-plans the import on the server (never trusts client results) with fresh plans
 * and ALL existing phones (archived members too: the phone is unique per business),
 * then sends only ok rows to the import_members RPC.
 */
export async function runImport(input: ImportInput): Promise<ImportOutcome> {
  await requireBusiness();
  const { t } = await getT();
  if (input.rows.length === 0) return { ok: false, error: t("importer.errors.noRows") };
  if (input.rows.length > MAX_IMPORT_ROWS) {
    return { ok: false, error: t("importer.errors.tooManyRows", { max: MAX_IMPORT_ROWS }) };
  }
  const supabase = await createServerSupabase();
  let plans;
  let existingPhones: Set<string>;
  try {
    plans = await listPlans(); // non-archived plans of this business (RLS-scoped)
    existingPhones = new Set(await listExistingPhones());
  } catch {
    return { ok: false, error: t("importer.errors.checkFailed") };
  }

  const results: ImportRowResult[] = planImport(input.rows, {
    mapping: input.mapping,
    planMap: input.planMap,
    defaultPlanId: input.defaultPlanId,
    plans,
    existingPhones,
    today: todayIST(),
  });

  const payload = results
    .filter((r) => r.ok && r.member)
    .map((r) => ({
      ok: true,
      rowIndex: r.rowIndex,
      member: r.member,
      ...(r.subscription ? { subscription: r.subscription } : {}), // never JSON null
    }));
  const failures = results.filter((r) => !r.ok).map((r) => ({ rowIndex: r.rowIndex, errors: r.errors }));

  if (payload.length === 0) return { ok: true, created: 0, skipped: failures.length, failures };

  const { data, error } = await supabase.rpc("import_members", { p_rows: payload });
  if (error) return { ok: false, error: t("importer.errors.importFailed") };
  const res = data as { created?: number; skipped?: number } | null;
  const created = res?.created ?? 0;
  return { ok: true, created, skipped: failures.length + (res?.skipped ?? 0), failures };
}
