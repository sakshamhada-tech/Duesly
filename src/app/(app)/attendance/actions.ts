"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/data/business";
import { listPlans } from "@/data/plans";
import { getMemberSubscriptions } from "@/data/attendance";
import { createServerSupabase } from "@/lib/supabase/server";
import { addDays, todayIST } from "@/domain/dates";
import { attendanceTarget } from "@/domain/renewal";
import { classesLeft } from "@/domain/status";
import { getT } from "@/i18n/server";
import type { T } from "@/i18n/translate";

export type MarkResult =
  | { ok: true; classesLeft: number | null; alreadyMarked: boolean }
  | { ok: false; reason: "no_active_subscription" | "pack_exhausted" | "expired" | "before_pack_start" }
  | { ok: false; reason: "error"; error: string };

export type UndoResult = { ok: true } | { ok: false; error: string };

/** RPC args generated from SQL are non-nullable, but these accept NULL; keys must be present. */
const sqlNull = <T>(v: T | null | undefined): T => (v ?? null) as T;
const err = (error: string): MarkResult => ({ ok: false, reason: "error", error });

const makeMarkSchema = (t: T) =>
  z.object({
    memberId: z.string().uuid(t("errors.memberNotFound")),
    /** Omit to mean "today in IST, as of this request" so a long-open app never uses yesterday. */
    attendedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, t("attendance.errors.invalidDate"))
      .refine((d) => addDays(d, 0) === d, t("attendance.errors.invalidDate"))
      .optional(),
  });

function revalidate(memberId?: string) {
  if (memberId) revalidatePath(`/members/${memberId}`);
  revalidatePath("/attendance");
  revalidatePath("/members");
  revalidatePath("/home");
}

export async function markAttended(input: z.input<ReturnType<typeof makeMarkSchema>>): Promise<MarkResult> {
  await requireBusiness();
  const { t } = await getT();
  const GENERIC = t("errors.generic");
  const parsed = makeMarkSchema(t).safeParse(input);
  if (!parsed.success) return err(parsed.error.issues[0]?.message ?? t("attendance.errors.checkDetails"));
  const { memberId } = parsed.data;
  const attendedOn = parsed.data.attendedOn ?? todayIST();
  if (attendedOn > todayIST()) return err(t("attendance.errors.futureDate"));

  try {
    const supabase = await createServerSupabase();
    const { data: member, error: mErr } = await supabase.from("members").select("id, archived_at").eq("id", memberId).maybeSingle();
    if (mErr) return err(GENERIC);
    if (!member || member.archived_at) return err(t("errors.memberNotFound"));

    const [subs, plans] = await Promise.all([getMemberSubscriptions(memberId), listPlans(true)]);

    // Already marked for that day: change nothing, report the current balance.
    const { data: existing, error: eErr } = await supabase
      .from("attendance")
      .select("id, subscription_id")
      .eq("member_id", memberId)
      .eq("attended_on", attendedOn)
      .maybeSingle();
    if (eErr) return err(GENERIC);
    if (existing) {
      const sub = subs.find((s) => s.id === existing.subscription_id);
      return { ok: true, classesLeft: sub ? classesLeft(sub) : null, alreadyMarked: true };
    }

    const target = attendanceTarget(subs, plans, attendedOn);
    if ("blocked" in target) return { ok: false, reason: target.blocked };
    // A renewed pack may only be restarted from today; never back-date it.
    if (target.restart && attendedOn < todayIST()) return { ok: false, reason: "before_pack_start" };

    const { error } = await supabase.rpc("mark_attended", {
      p_member_id: memberId,
      p_subscription_id: target.subscriptionId,
      p_attended_on: attendedOn,
      p_restart_start: sqlNull(target.restart?.startDate),
      p_restart_end: sqlNull(target.restart?.endDate),
    });
    if (error) return err(GENERIC);

    const { data: fresh, error: fErr } = await supabase
      .from("subscriptions")
      .select("kind, classes_total, classes_used")
      .eq("id", target.subscriptionId)
      .maybeSingle();
    revalidate(memberId);
    if (fErr || !fresh) return { ok: true, classesLeft: null, alreadyMarked: false };
    const left = fresh.kind === "class_pack" && fresh.classes_total !== null ? fresh.classes_total - fresh.classes_used : null;
    return { ok: true, classesLeft: left, alreadyMarked: false };
  } catch {
    return err(GENERIC);
  }
}

export async function undoAttendance(input: { attendanceId: string }): Promise<UndoResult> {
  await requireBusiness();
  const { t } = await getT();
  const GENERIC = t("errors.generic");
  const parsed = z.object({ attendanceId: z.string().uuid(t("attendance.errors.recordNotFound")) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC };
  try {
    const supabase = await createServerSupabase();
    const { data: row } = await supabase.from("attendance").select("member_id").eq("id", parsed.data.attendanceId).maybeSingle();
    const { error } = await supabase.rpc("undo_attendance", { p_attendance_id: parsed.data.attendanceId, p_today: todayIST() });
    if (error) {
      if (error.code === "P0001") return { ok: false, error: t("attendance.errors.undoSameDay") };
      if (error.code === "P0002") return { ok: false, error: t("attendance.errors.alreadyRemoved") };
      return { ok: false, error: GENERIC };
    }
    revalidate(row?.member_id);
    return { ok: true };
  } catch {
    return { ok: false, error: GENERIC };
  }
}
