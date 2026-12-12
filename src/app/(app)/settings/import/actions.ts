"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/data/business";
import { runImport, type ImportOutcome } from "@/data/imports";

const FIELDS = ["name", "phone", "plan", "start_date", "end_date", "classes_left", "ignore"] as const;

const schema = z.object({
  rows: z.array(z.array(z.string().max(500)).max(50)).max(5000),
  mapping: z.array(z.enum(FIELDS)).max(50),
  planMap: z.record(z.string().max(200), z.string().uuid()),
  defaultPlanId: z.string().uuid().nullable(),
});

export async function commitImport(input: unknown): Promise<ImportOutcome> {
  await requireBusiness();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That import could not be read. Please start again." };
  const outcome = await runImport(parsed.data);
  if (outcome.ok && outcome.created > 0) {
    revalidatePath("/members");
    revalidatePath("/home");
  }
  return outcome;
}
