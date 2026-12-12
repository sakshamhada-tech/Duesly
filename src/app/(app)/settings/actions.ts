"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentBusiness, requireBusiness } from "@/data/business";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import { createServerSupabase } from "@/lib/supabase/server";

export type SettingsState = { error: string | null; saved?: boolean };

const GENERIC = "We could not save your changes. Please try again.";
const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

/** Updates the caller's business row; detects "nothing updated". */
async function updateBusiness(values: TablesUpdate<"businesses">, businessId: string): Promise<SettingsState> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("businesses").update(values).eq("id", businessId).select("id");
  if (error) return { error: GENERIC };
  if (!data || data.length === 0) return { error: "We could not find your business. Please sign in again." };
  revalidatePath("/", "layout");
  return { error: null, saved: true };
}

const businessSchema = z.object({
  name: z.string().trim().min(1, "Please enter your business name").max(100, "That name is too long"),
  type: z.enum(["gym", "library", "yoga", "dance", "other"], { message: "Please choose a business type" }),
  upi: z.string().trim().max(100, "That UPI ID is too long"),
});

export async function saveBusiness(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const business = await requireBusiness();
  const p = businessSchema.safeParse({ name: str(formData, "name"), type: str(formData, "type"), upi: str(formData, "upi") });
  if (!p.success) return { error: p.error.issues[0]?.message ?? GENERIC };
  return updateBusiness({ name: p.data.name, type: p.data.type, upi_id: p.data.upi === "" ? null : p.data.upi }, business.id);
}

const intIn = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${label} must be a whole number`)
    .transform(Number)
    .refine((n) => n >= min && n <= max, `${label} must be between ${min} and ${max}`);

const rulesSchema = z.object({
  remindDaysBefore: intIn("Remind days before", 0, 30),
  overdue: z.string(),
  lapseAfterDays: intIn("Days until lapsed", 1, 90),
  lowClassesThreshold: intIn("Low classes threshold", 0, 20),
});

export async function saveReminderRules(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const business = await requireBusiness();
  const p = rulesSchema.safeParse({
    remindDaysBefore: str(formData, "remindDaysBefore"),
    overdue: str(formData, "overdueReminderDays"),
    lapseAfterDays: str(formData, "lapseAfterDays"),
    lowClassesThreshold: str(formData, "lowClassesThreshold"),
  });
  if (!p.success) return { error: p.error.issues[0]?.message ?? GENERIC };
  const parts = p.data.overdue.split(",").map((s) => s.trim()).filter((s) => s !== "");
  const days: number[] = [];
  for (const part of parts) {
    const n = intIn("Overdue reminder days", 0, 60).safeParse(part);
    if (!n.success) return { error: "Overdue reminder days must be whole numbers from 0 to 60, separated by commas, like 0, 3, 7" };
    days.push(n.data);
  }
  const overdue = [...new Set(days)].sort((a, b) => a - b);
  if (overdue.length > 10) return { error: "Please use at most 10 overdue reminder days" };
  return updateBusiness(
    {
      remind_days_before: p.data.remindDaysBefore,
      overdue_reminder_days: overdue,
      lapse_after_days: p.data.lapseAfterDays,
      low_classes_threshold: p.data.lowClassesThreshold,
    },
    business.id,
  );
}

const tpl = (label: string) => z.string().trim().min(1, `The ${label} template cannot be empty`).max(1000, `The ${label} template is too long`);
const templatesSchema = z.object({ expiring: tpl("ending soon"), overdue: tpl("overdue"), lowClasses: tpl("low classes") });

export async function saveTemplates(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const business = await requireBusiness();
  const p = templatesSchema.safeParse({ expiring: str(formData, "expiring"), overdue: str(formData, "overdue"), lowClasses: str(formData, "lowClasses") });
  if (!p.success) return { error: p.error.issues[0]?.message ?? GENERIC };
  return updateBusiness(
    { template_expiring: p.data.expiring, template_overdue: p.data.overdue, template_low_classes: p.data.lowClasses },
    business.id,
  );
}

export async function signOut(): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

export async function deleteAccount(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const business = await getCurrentBusiness();
  if (!business) redirect("/onboarding");
  if (str(formData, "confirm").trim() !== business.name.trim()) return { error: "The name does not match. Type your business name exactly." };
  const { error } = await supabase.rpc("delete_business");
  if (error) return { error: "We could not delete your account. Please try again." };
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
