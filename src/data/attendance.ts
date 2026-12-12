import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireBusiness } from "@/data/business";
import { toSub, listMembersWithStatus, type SubRow } from "@/data/members";
import type { StatusResult } from "@/domain/status";
import type { ISODate, Subscription } from "@/domain/types";

export type ChecklistRow = {
  memberId: string;
  name: string;
  phone: string | null;
  status: StatusResult;
  isPack: boolean;
  attendanceId: string | null;
};

/** Checklist for one date: non-archived members who are not no_plan/lapsed, class packs first, marked ones flagged. */
export async function listAttendanceChecklist(date: ISODate): Promise<ChecklistRow[]> {
  await requireBusiness();
  const supabase = await createServerSupabase();
  const [members, marks] = await Promise.all([
    listMembersWithStatus(),
    fetchAllPages<{ id: string; member_id: string }>((from, to) =>
      supabase.from("attendance").select("id, member_id").eq("attended_on", date).order("id", { ascending: true }).range(from, to),
    ),
  ]);
  const marked = new Map(marks.map((m) => [m.member_id, m.id]));
  return members
    .filter((m) => m.status.status !== "no_plan" && m.status.status !== "lapsed")
    .map<ChecklistRow>(({ member, status }) => ({
      memberId: member.id,
      name: member.name,
      phone: member.phoneE164,
      status,
      isPack: status.inEffect?.kind === "class_pack",
      attendanceId: marked.get(member.id) ?? null,
    }))
    .sort((a, b) => Number(b.isPack) - Number(a.isPack) || a.name.localeCompare(b.name));
}

/** Every subscription of one member (cancelled ones included; the domain ignores them). */
export async function getMemberSubscriptions(memberId: string): Promise<Subscription[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("subscriptions").select("*").eq("member_id", memberId);
  if (error) throw new Error("Could not load memberships");
  return (data as SubRow[]).map(toSub);
}
