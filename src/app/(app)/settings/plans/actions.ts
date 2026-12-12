"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseRupeesToPaise } from "@/domain/money";

export type FormState = { error: string | null; values?: Record<string, string> };

function echo(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ["name", "price", "classCount", "durationValue"]) {
    const v = formData.get(k);
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

const planSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(1, "Please give the plan a name").max(60, "Plan name is too long"),
    kind: z.enum(["time", "class_pack"]),
    price: z.string(),
    durationValue: z.coerce.number().int("Please enter a whole number for the duration").min(1, "Duration must be at least 1").max(3650),
    durationUnit: z.enum(["day", "week", "month", "year"]),
    classCount: z.string().optional(),
  })
  .transform((v, ctx) => {
    const pricePaise = parseRupeesToPaise(v.price);
    if (pricePaise === null || pricePaise > 100_000_000) {
      ctx.addIssue({ code: "custom", message: "Please enter a valid price, like 1500" });
      return z.NEVER;
    }
    let classCount: number | null = null;
    if (v.kind === "class_pack") {
      classCount = Number(v.classCount);
      if (!Number.isInteger(classCount) || classCount < 1 || classCount > 1000) {
        ctx.addIssue({ code: "custom", message: "Please enter how many classes the pack includes" });
        return z.NEVER;
      }
    }
    // A class pack's duration is its validity, always counted in days.
    const durationUnit = v.kind === "class_pack" ? "day" : v.durationUnit;
    return { id: v.id, name: v.name, kind: v.kind, pricePaise, durationValue: v.durationValue, durationUnit, classCount };
  });

export async function savePlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const business = await requireBusiness();
  const idRaw = formData.get("id");
  const parsed = planSchema.safeParse({
    id: typeof idRaw === "string" && idRaw ? idRaw : undefined,
    name: formData.get("name") ?? "",
    kind: formData.get("kind"),
    price: formData.get("price") ?? "",
    durationValue: formData.get("durationValue") ?? "",
    durationUnit: formData.get("durationUnit") ?? "day",
    classCount: (formData.get("classCount") as string | null) ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the details and try again.", values: echo(formData) };
  const p = parsed.data;

  const supabase = await createServerSupabase();
  const values = {
    name: p.name,
    kind: p.kind,
    price_paise: p.pricePaise,
    duration_value: p.durationValue,
    duration_unit: p.durationUnit,
    class_count: p.classCount,
  };
  if (p.id) {
    const { data, error } = await supabase.from("plans").update(values).eq("id", p.id).select("id");
    if (error) return { error: "We could not save this plan. Please try again.", values: echo(formData) };
    if (!data || data.length === 0) return { error: "We could not find this plan. It may have been removed.", values: echo(formData) };
  } else {
    const { error } = await supabase.from("plans").insert({ ...values, business_id: business.id });
    if (error) return { error: "We could not save this plan. Please try again.", values: echo(formData) };
  }

  revalidatePath("/settings/plans");
  redirect("/settings/plans");
}

export async function archivePlan(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireBusiness();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "We could not find this plan." };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("plans")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id.data)
    .is("archived_at", null)
    .select("id");
  if (error) return { error: "We could not archive this plan. Please try again." };
  if (!data || data.length === 0) return { error: "We could not find this plan. It may already be archived." };
  revalidatePath("/settings/plans");
  return { error: null };
}
