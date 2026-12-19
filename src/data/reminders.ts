import { reminderPhone } from "@/domain/demoSend";
import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireBusiness } from "@/data/business";
import { listMembersWithStatus } from "@/data/members";
import { listPlans } from "@/data/plans";
import { todayIST } from "@/domain/dates";
import { dueTrigger, needsReminder, templateKeyFor, type ReminderLogEntry, type ReminderTrigger, type TemplateKey } from "@/domain/reminders";
import type { StatusResult } from "@/domain/status";
import { firstName, reminderAmountPaise, renderTemplate, whatsappUrl } from "@/domain/templates";
import type { Business, Member, Plan } from "@/domain/types";
import type { T } from "@/i18n/translate";

export type RemindItem = {
  member: Member;
  status: StatusResult;
  subscriptionId: string;
  trigger: ReminderTrigger;
  templateKey: TemplateKey;
  message: string;
  url: string;
};

type LogRow = { subscription_id: string; trigger: string; sent_at: string };

export const toLogEntry = (r: LogRow): ReminderLogEntry => ({
  subscriptionId: r.subscription_id,
  trigger: r.trigger as ReminderTrigger,
  sentAt: r.sent_at,
});

/** "Ends in 2 days", "Ends today", "Overdue 3 days", "Ended today", "1 class left" (in the reader's language). */
export function reasonLabel(trigger: ReminderTrigger, st: StatusResult, t: T): string {
  const overdue = () => {
    const n = st.daysSinceExpiry ?? 0;
    return n === 0 ? t("remind.reason.endedToday") : t("remind.reason.overdue", { count: n });
  };
  if (trigger === "low_classes") return t("remind.reason.classesLeft", { count: Math.max(st.classesLeft ?? 0, 0) });
  if (trigger === "before_expiry") return t("remind.reason.endsIn", { count: st.daysToExpiry ?? 0 });
  if (trigger === "expiry_day") return st.daysSinceExpiry === null ? t("remind.reason.endsToday") : overdue();
  return overdue();
}

/** The rendered message and WhatsApp link for a member's in-effect subscription. Null without a phone or plan. */
export function buildReminder(
  business: Business,
  plans: Plan[],
  member: Member,
  st: StatusResult,
  templateKey: TemplateKey,
): { message: string; url: string } | null {
  const sub = st.inEffect;
  if (!member.phoneE164 || !sub) return null;
  // A low-classes message needs a number; fall back to the plain expiring text rather than render a blank.
  const key: TemplateKey = templateKey === "lowClasses" && st.classesLeft === null ? "expiring" : templateKey;
  const message = renderTemplate(business.templates[key], {
    name: firstName(member.name),
    business: business.name,
    plan: sub.planName,
    endDate: st.daysSinceExpiry !== null && st.lastValidDay !== null ? st.lastValidDay : sub.endDate,
    amountPaise: reminderAmountPaise(plans.find((p) => p.id === sub.planId), sub),
    upi: business.upiId,
    classesLeft: key === "lowClasses" ? Math.max(st.classesLeft ?? 0, 0) : null,
  });
  return { message, url: whatsappUrl(reminderPhone(business, member.phoneE164), message) };
}

/** Members due a reminder today, most urgent first. */
export async function getRemindToday(): Promise<RemindItem[]> {
  const business = await requireBusiness();
  const supabase = await createServerSupabase();
  const [members, plans, logRows] = await Promise.all([
    listMembersWithStatus(),
    listPlans(true),
    fetchAllPages<LogRow>((from, to) =>
      supabase.from("reminder_log").select("subscription_id, trigger, sent_at").order("id", { ascending: true }).range(from, to),
    ),
  ]);
  const logs = logRows.map(toLogEntry);
  const today = todayIST();
  const items: RemindItem[] = [];
  for (const { member, status } of members) {
    if (!member.phoneE164 || !status.inEffect) continue;
    const due = needsReminder(status, business.reminders, today, logs);
    if (!due) continue;
    const built = buildReminder(business, plans, member, status, due.templateKey);
    if (!built) continue;
    items.push({
      member,
      status,
      subscriptionId: status.inEffect.id,
      trigger: due.trigger,
      templateKey: due.templateKey,
      ...built,
    });
  }
  const rank = (i: RemindItem) => (i.status.daysSinceExpiry !== null ? -1000 - i.status.daysSinceExpiry : (i.status.daysToExpiry ?? 0));
  return items.sort((a, b) => rank(a) - rank(b) || a.member.name.localeCompare(b.member.name));
}

/** A plain "Hi <name>, this is <business>." chat link. The member must have a phone. */
export function greetingUrl(business: Business, member: Member): string {
  return whatsappUrl(reminderPhone(business, member.phoneE164), `Hi ${firstName(member.name)}, this is ${business.name}.`);
}

export type MemberReminder =
  | { kind: "due"; subscriptionId: string; trigger: ReminderTrigger; url: string }
  | { kind: "plain"; url: string };

/** What the member page's WhatsApp button does: the due reminder (logged), else a plain message (greeting when already renewed). */
export async function getMemberReminder(member: Member, st: StatusResult): Promise<MemberReminder | null> {
  const business = await requireBusiness();
  if (!member.phoneE164) return null;
  const plans = await listPlans(true);
  const trig = dueTrigger(st, business.reminders, todayIST());
  const sub = st.inEffect;
  if (trig && sub) {
    const built = buildReminder(business, plans, member, st, templateKeyFor(trig, st));
    // `alreadySent` is re-checked by logReminder on tap; the page only needs the due trigger.
    if (built) return { kind: "due", subscriptionId: sub.id, trigger: trig, url: built.url };
  }
  // Already renewed or up to date: a plain greeting, never an amount or a date.
  if (st.upcoming || st.renewedBy || st.status === "active") return { kind: "plain", url: greetingUrl(business, member) };
  const built = buildReminder(business, plans, member, st, "expiring");
  if (built) return { kind: "plain", url: built.url };
  // No plan to talk about: just open the chat with a greeting.
  return { kind: "plain", url: greetingUrl(business, member) };
}
