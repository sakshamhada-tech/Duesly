"use server";

import { ACCOUNT_FIELD } from "@/lib/account";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentBusiness, requireSameBusiness } from "@/data/business";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import { createServerSupabase } from "@/lib/supabase/server";
import { getT } from "@/i18n/server";
import type { T } from "@/i18n/translate";

export type SettingsState = { error: string | null; saved?: boolean };

const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");

/** Updates the caller's business row; detects "nothing updated". */
async function updateBusiness(values: TablesUpdate<"businesses">, businessId: string): Promise<SettingsState> {
  const { t } = await getT();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("businesses").update(values).eq("id", businessId).select("id");
  if (error) return { error: t("settings.errors.generic") };
  if (!data || data.length === 0) return { error: t("settings.errors.businessNotFound") };
  revalidatePath("/", "layout");
  return { error: null, saved: true };
}

const businessSchema = (t: T) =>
  z.object({
    name: z.string().trim().min(1, t("settings.business.nameRequired")).max(100, t("settings.business.nameTooLong")),
    type: z.enum(["gym", "library", "yoga", "dance", "other"], { message: t("settings.business.typeRequired") }),
    upi: z.string().trim().max(100, t("settings.business.upiTooLong")),
  });

export async function saveBusiness(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const business = await requireSameBusiness(formData.get(ACCOUNT_FIELD));
  const { t } = await getT();
  if (!business) return { error: t("errors.accountChanged") };
  const p = businessSchema(t).safeParse({ name: str(formData, "name"), type: str(formData, "type"), upi: str(formData, "upi") });
  if (!p.success) return { error: p.error.issues[0]?.message ?? t("settings.errors.generic") };
  return updateBusiness({ name: p.data.name, type: p.data.type, upi_id: p.data.upi === "" ? null : p.data.upi }, business.id);
}

const intIn = (t: T, field: string, min: number, max: number) => {
  const label = t(`settings.reminders.fields.${field}`);
  return z
    .string()
    .trim()
    .regex(/^\d+$/, t("settings.reminders.wholeNumber", { label }))
    .transform(Number)
    .refine((n) => n >= min && n <= max, t("settings.reminders.between", { label, min, max }));
};

const rulesSchema = (t: T) =>
  z.object({
    remindDaysBefore: intIn(t, "remindDaysBefore", 0, 30),
    overdue: z.string(),
    lapseAfterDays: intIn(t, "lapseAfterDays", 1, 90),
    lowClassesThreshold: intIn(t, "lowClassesThreshold", 0, 20),
  });

export async function saveReminderRules(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const business = await requireSameBusiness(formData.get(ACCOUNT_FIELD));
  const { t } = await getT();
  if (!business) return { error: t("errors.accountChanged") };
  const p = rulesSchema(t).safeParse({
    remindDaysBefore: str(formData, "remindDaysBefore"),
    overdue: str(formData, "overdueReminderDays"),
    lapseAfterDays: str(formData, "lapseAfterDays"),
    lowClassesThreshold: str(formData, "lowClassesThreshold"),
  });
  if (!p.success) return { error: p.error.issues[0]?.message ?? t("settings.errors.generic") };
  const parts = p.data.overdue.split(",").map((s) => s.trim()).filter((s) => s !== "");
  const days: number[] = [];
  for (const part of parts) {
    const n = intIn(t, "overdueDays", 0, 60).safeParse(part);
    if (!n.success) return { error: t("settings.reminders.overdueInvalid") };
    days.push(n.data);
  }
  const overdue = [...new Set(days)].sort((a, b) => a - b);
  if (overdue.length > 10) return { error: t("settings.reminders.overdueTooMany") };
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

const tpl = (t: T, key: string) => {
  const label = t(`templates.names.${key}`);
  return z.string().trim().min(1, t("templates.empty", { label })).max(1000, t("templates.tooLong", { label }));
};
const templatesSchema = (t: T) => z.object({ expiring: tpl(t, "expiring"), overdue: tpl(t, "overdue"), lowClasses: tpl(t, "lowClasses") });

export async function saveTemplates(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const business = await requireSameBusiness(formData.get(ACCOUNT_FIELD));
  const { t } = await getT();
  if (!business) return { error: t("errors.accountChanged") };
  const p = templatesSchema(t).safeParse({ expiring: str(formData, "expiring"), overdue: str(formData, "overdue"), lowClasses: str(formData, "lowClasses") });
  if (!p.success) return { error: p.error.issues[0]?.message ?? t("settings.errors.generic") };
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
  const { t } = await getT();
  // A tab opened for another account must never delete this one (names can match).
  if (formData.get(ACCOUNT_FIELD) !== business.id) return { error: t("errors.accountChanged") };
  if (str(formData, "confirm").trim() !== business.name.trim()) return { error: t("settings.deleteAccount.mismatch") };
  const { error } = await supabase.rpc("delete_business");
  if (error) return { error: t("settings.deleteAccount.failed") };
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
