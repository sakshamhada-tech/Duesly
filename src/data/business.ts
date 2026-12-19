import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { DEFAULT_REMINDERS, defaultTemplates } from "@/domain/templates";
import { getLocale } from "@/i18n/server";
import { noBusinessRedirect } from "@/domain/demo";
import type { Business, BusinessType } from "@/domain/types";

/** The signed-in user's business (derived from the session via RLS), or null. */
export const getCurrentBusiness = cache(async (): Promise<Business | null> => {
  const supabase = await createServerSupabase();
  const { data: row, error } = await supabase.from("businesses").select("*").limit(1).maybeSingle();
  // Never treat a failed read as "no business": that would send an existing owner back to onboarding.
  if (error) throw new Error("Could not load your business");
  if (!row) return null;
  // A template never saved falls back to the default wording in the current language; saved wording is never changed.
  const needsDefault = row.template_expiring === null || row.template_overdue === null || row.template_low_classes === null;
  const defaults = defaultTemplates(needsDefault ? await getLocale() : "en");
  return {
    id: row.id,
    name: row.name,
    type: row.type as BusinessType,
    upiId: row.upi_id,
    tier: row.tier,
    isDemo: row.is_demo,
    demoPhoneE164: row.demo_phone_e164,
    reminders: {
      remindDaysBefore: row.remind_days_before ?? DEFAULT_REMINDERS.remindDaysBefore,
      overdueReminderDays: row.overdue_reminder_days ?? DEFAULT_REMINDERS.overdueReminderDays,
      lapseAfterDays: row.lapse_after_days ?? DEFAULT_REMINDERS.lapseAfterDays,
      lowClassesThreshold: row.low_classes_threshold ?? DEFAULT_REMINDERS.lowClassesThreshold,
    },
    templates: {
      expiring: row.template_expiring ?? defaults.expiring,
      overdue: row.template_overdue ?? defaults.overdue,
      lowClasses: row.template_low_classes ?? defaults.lowClasses,
    },
  };
});

/** For pages inside the (app) group: redirects to /login or /onboarding when needed. */
/**
 * The current business, or null when the page that sent the request was opened for a different
 * account (a stale tab after switching accounts in another tab). Use in every action that creates
 * or overwrites account data without naming an existing row; `expected` is the form's account field.
 */
export async function requireSameBusiness(expected: unknown): Promise<Business | null> {
  const business = await requireBusiness();
  return typeof expected === "string" && expected === business.id ? business : null;
}

export async function requireBusiness(): Promise<Business> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const business = await getCurrentBusiness();
  if (!business) redirect(noBusinessRedirect(user.is_anonymous === true));
  return business;
}
