import { UUID_RE } from "@/lib/uuid";
import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireBusiness } from "@/data/business";
import { memberStatus, type StatusResult } from "@/domain/status";
import { todayIST } from "@/domain/dates";
import type { ISODate, Member, PaymentMethod, PlanKind, Subscription } from "@/domain/types";

type MemberRow = {
  id: string;
  name: string;
  phone_e164: string | null;
  notes: string | null;
  joined_on: string;
  archived_at: string | null;
};

export type SubRow = {
  id: string;
  member_id: string;
  plan_id: string;
  plan_name: string;
  kind: string;
  price_paise: number;
  classes_total: number | null;
  classes_used: number;
  start_date: string;
  end_date: string;
  exhausted_on: string | null;
  cancelled_at: string | null;
  created_at: string;
};

const toMember = (r: MemberRow): Member => ({
  id: r.id,
  name: r.name,
  phoneE164: r.phone_e164,
  notes: r.notes,
  joinedOn: r.joined_on,
  archivedAt: r.archived_at,
});

export const toSub = (r: SubRow): Subscription => ({
  id: r.id,
  memberId: r.member_id,
  planId: r.plan_id,
  planName: r.plan_name,
  kind: r.kind as PlanKind,
  pricePaise: r.price_paise,
  classesTotal: r.classes_total,
  classesUsed: r.classes_used,
  startDate: r.start_date,
  endDate: r.end_date,
  exhaustedOn: r.exhausted_on,
  cancelledAt: r.cancelled_at,
  createdAt: r.created_at,
});

export type MemberWithStatus = { member: Member; status: StatusResult };

/** Active (non-archived) members with computed status: two queries, grouped in TS. */
export async function listMembersWithStatus(): Promise<MemberWithStatus[]> {
  const business = await requireBusiness();
  const supabase = await createServerSupabase();
  const [memberRows, subRows] = await Promise.all([
    fetchAllPages<MemberRow>((from, to) =>
      supabase.from("members").select("*").is("archived_at", null).order("id", { ascending: true }).range(from, to),
    ),
    fetchAllPages<SubRow>((from, to) =>
      supabase.from("subscriptions").select("*").is("cancelled_at", null).order("id", { ascending: true }).range(from, to),
    ),
  ]);
  const activeIds = new Set(memberRows.map((m) => m.id));

  const byMember = new Map<string, Subscription[]>();
  for (const row of subRows) {
    if (!activeIds.has(row.member_id)) continue;
    const s = toSub(row);
    const list = byMember.get(s.memberId);
    if (list) list.push(s);
    else byMember.set(s.memberId, [s]);
  }
  const today = todayIST();
  return memberRows
    .map((row) => {
    const member = toMember(row);
    return { member, status: memberStatus(byMember.get(member.id) ?? [], today, business.reminders) };
    })
    .sort((a, b) => a.member.name.localeCompare(b.member.name));
}

export type PaymentItem = {
  id: string;
  amountPaise: number;
  method: PaymentMethod;
  paidOn: ISODate;
  note: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  subscriptionId: string;
  createdAt: string;
};
export type AttendanceItem = { id: string; attendedOn: ISODate; subscriptionId: string | null };
export type AuditItem = { id: string; entity: string; entityId: string; action: string; at: string };

export async function getMemberDetail(id: string) {
  if (!UUID_RE.test(id)) return null;
  const business = await requireBusiness();
  const supabase = await createServerSupabase();
  const { data: row, error } = await supabase.from("members").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load member");
  if (!row) return null;

  const [subs, pays, att] = await Promise.all([
    supabase.from("subscriptions").select("*").eq("member_id", id).order("start_date", { ascending: false }),
    supabase.from("payments").select("*").eq("member_id", id).order("created_at", { ascending: false }).limit(100),
    supabase.from("attendance").select("*").eq("member_id", id).order("attended_on", { ascending: false }).limit(100),
  ]);
  if (subs.error || pays.error || att.error) throw new Error("Could not load member");

  // Corrections are audited against the payment / subscription, so look those ids up too.
  const entityIds = [id, ...(subs.data ?? []).map((s) => s.id), ...(pays.data ?? []).map((p) => p.id)];
  const audit = await supabase
    .from("audit_log")
    .select("*")
    .in("entity_id", entityIds)
    .in("action", ["edit", "void", "cancel"])
    .order("at", { ascending: false })
    .limit(100);
  if (audit.error) throw new Error("Could not load member");

  const subscriptions = (subs.data ?? []).map(toSub);
  return {
    member: toMember(row),
    status: memberStatus(subscriptions, todayIST(), business.reminders),
    subscriptions,
    payments: (pays.data ?? []).map<PaymentItem>((p) => ({
      id: p.id,
      amountPaise: p.amount_paise,
      method: p.method as PaymentMethod,
      paidOn: p.paid_on,
      note: p.note,
      voidedAt: p.voided_at,
      voidReason: p.void_reason,
      subscriptionId: p.subscription_id,
      createdAt: p.created_at,
    })),
    attendance: (att.data ?? []).map<AttendanceItem>((a) => ({
      id: a.id,
      attendedOn: a.attended_on,
      subscriptionId: a.subscription_id,
    })),
    audit: (audit.data ?? []).map<AuditItem>((a) => ({ id: a.id, entity: a.entity, entityId: a.entity_id, action: a.action, at: a.at })),
  };
}
