"use server";

import { z } from "zod";
import { requireBusiness } from "@/data/business";
import { listPlans } from "@/data/plans";
import { buildReminder, greetingUrl, toLogEntry } from "@/data/reminders";
import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";
import { todayIST } from "@/domain/dates";
import { dueTrigger, needsReminder, templateKeyFor } from "@/domain/reminders";
import { memberStatus } from "@/domain/status";
import { toSub } from "@/data/members";
import type { SubRow } from "@/data/members";

export type LogReminderResult = { ok: true; url: string; alreadySent: boolean; noLongerDue?: boolean } | { ok: false; error: string };

const GENERIC = "Something went wrong. Please try again.";

const schema = z.object({
  memberId: z.string().uuid("We could not find that member."),
  subscriptionId: z.string().uuid("We could not find that membership."),
  trigger: z.string().regex(/^(before_expiry|expiry_day|overdue_[0-9]+|low_classes)$/, "That reminder is not valid."),
});

/**
 * Record that a reminder was sent and return the WhatsApp link. The due trigger is recomputed here;
 * the client's trigger is ignored (it may be stale), and the one whose template is returned is logged.
 */
export async function logReminder(input: z.input<typeof schema>): Promise<LogReminderResult> {
  const business = await requireBusiness();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC };
  const { memberId } = parsed.data;

  try {
    const supabase = await createServerSupabase();
    const { data: member, error: mErr } = await supabase.from("members").select("*").eq("id", memberId).maybeSingle();
    if (mErr) return { ok: false, error: GENERIC };
    if (!member || member.archived_at) return { ok: false, error: "We could not find that member." };
    if (!member.phone_e164) return { ok: false, error: "This member has no phone number." };

    const [subRows, logRows, plans] = await Promise.all([
      fetchAllPages<SubRow>((from, to) =>
        supabase.from("subscriptions").select("*").eq("member_id", memberId).is("cancelled_at", null).order("id", { ascending: true }).range(from, to),
      ),
      fetchAllPages<{ subscription_id: string; trigger: string; sent_at: string }>((from, to) =>
        supabase.from("reminder_log").select("subscription_id, trigger, sent_at").eq("member_id", memberId).order("id", { ascending: true }).range(from, to),
      ),
      listPlans(true),
    ]);
    const today = todayIST();
    const status = memberStatus(subRows.map(toSub), today, business.reminders);
    const logs = logRows.map(toLogEntry);
    const due = needsReminder(status, business.reminders, today, logs);
    // A trigger can be due yet already logged: the message still uses its template, but we flag it so the UI does not auto-open.
    const trig = dueTrigger(status, business.reminders, today);
    const alreadySent = trig !== null && due === null;

    const domainMember = {
      id: member.id, name: member.name, phoneE164: member.phone_e164, notes: member.notes,
      joinedOn: member.joined_on, archivedAt: member.archived_at,
    };
    // Already renewed or up to date: nothing to log, and the UI must not auto-open a reminder.
    if (trig === null && (status.upcoming || status.renewedBy || status.status === "active")) {
      return { ok: true, url: greetingUrl(business, domainMember), alreadySent: false, noLongerDue: true };
    }
    const built = buildReminder(business, plans, domainMember, status, trig !== null ? templateKeyFor(trig, status) : "expiring");
    if (!built) return { ok: false, error: "This member has no current plan to remind about." };

    // Log the trigger whose template was just built, even if this page was opened before it changed.
    if (due && status.inEffect) {
      const { error } = await supabase
        .from("reminder_log")
        .insert({ business_id: business.id, member_id: memberId, subscription_id: status.inEffect.id, trigger: due.trigger });
      if (error) return { ok: false, error: GENERIC };
      // No revalidatePath here: it would re-render /remind and drop the row the owner just sent to.
      // Dynamic pages are not cached on the client, so Home picks up the new count on its next visit.
    }
    return { ok: true, url: built.url, alreadySent };
  } catch {
    return { ok: false, error: GENERIC };
  }
}
