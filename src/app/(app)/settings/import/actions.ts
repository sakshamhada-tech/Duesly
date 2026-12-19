"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireBusiness, requireSameBusiness } from "@/data/business";
import { MAX_IMPORT_CELL_CHARS, MAX_IMPORT_COLUMNS, MAX_IMPORT_ROWS } from "@/domain/importer";
import { runImport, type ImportOutcome } from "@/data/imports";
import { getT } from "@/i18n/server";

const FIELDS = ["name", "phone", "plan", "start_date", "end_date", "classes_left", "ignore"] as const;

const schema = z.object({
  rows: z.array(z.array(z.string().max(MAX_IMPORT_CELL_CHARS)).max(MAX_IMPORT_COLUMNS)).max(MAX_IMPORT_ROWS),
  mapping: z.array(z.enum(FIELDS)).max(MAX_IMPORT_COLUMNS),
  planMap: z.record(z.string().max(200), z.string().uuid()),
  defaultPlanId: z.string().uuid().nullable(),
  account: z.string().max(64).optional(),
});

export async function commitImport(input: unknown): Promise<ImportOutcome> {
  await requireBusiness();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const { t } = await getT();
    return { ok: false, error: t("importer.errors.unreadable") };
  }
  if (!(await requireSameBusiness(parsed.data.account))) {
    const { t } = await getT();
    return { ok: false, error: t("errors.accountChanged") };
  }
  const outcome = await runImport(parsed.data);
  if (outcome.ok && outcome.created > 0) {
    revalidatePath("/members");
    revalidatePath("/home");
  }
  return outcome;
}
