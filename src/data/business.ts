import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { DEFAULT_REMINDERS, DEFAULT_TEMPLATES } from "@/domain/templates";
import type { Business, BusinessType } from "@/domain/types";

/** The signed-in user's business (derived from the session via RLS), or null. */
export const getCurrentBusiness = cache(async (): Promise<Business | null> => {
  const supabase = await createServerSupabase();
  const { data: row, error } = await supabase.from("businesses").select("*").limit(1).maybeSingle();
  // Never treat a failed read as "no business": that would send an existing owner back to onboarding.
  if (error) throw new Error("Could not load your business");
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    type: row.type as BusinessType,
    upiId: row.upi_id,
    tier: row.tier,
    reminders: {
      remindDaysBefore: row.remind_days_before ?? DEFAULT_REMINDERS.remindDaysBefore,
      overdueReminderDays: row.overdue_reminder_days ?? DEFAULT_REMINDERS.overdueReminderDays,
      lapseAfterDays: row.lapse_after_days ?? DEFAULT_REMINDERS.lapseAfterDays,
      lowClassesThreshold: row.low_classes_threshold ?? DEFAULT_REMINDERS.lowClassesThreshold,
    },
    templates: {
      expiring: row.template_expiring ?? DEFAULT_TEMPLATES.expiring,
      overdue: row.template_overdue ?? DEFAULT_TEMPLATES.overdue,
      lowClasses: row.template_low_classes ?? DEFAULT_TEMPLATES.lowClasses,
    },
  };
});

/** For pages inside the (app) group: redirects to /login or /onboarding when needed. */
export async function requireBusiness(): Promise<Business> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const business = await getCurrentBusiness();
  if (!business) redirect("/onboarding");
  return business;
}
