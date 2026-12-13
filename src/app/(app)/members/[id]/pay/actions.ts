"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/data/business";
import { getPlan } from "@/data/plans";
import { createServerSupabase } from "@/lib/supabase/server";
import { addDays, planEndDate, todayIST } from "@/domain/dates";
import { getT } from "@/i18n/server";
import type { Vars } from "@/i18n/translate";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** `key` is a text key (`payments.errors.*`); the message is translated into the request's language. */
async function fail(key: string, vars?: Vars): Promise<ActionResult> {
  const { t } = await getT();
  return { ok: false, error: t(key, vars) };
}
/** RPC args generated from SQL are non-nullable, but these functions accept NULL ("keep"/"none"); keys must be present. */
const sqlNull = <T>(v: T | null | undefined): T => (v ?? null) as T;
const GENERIC = "payments.errors.generic";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "payments.errors.invalidDate")
  .refine((d) => addDays(d, 0) === d, "payments.errors.invalidDate");
const uuid = z.string().uuid("payments.errors.recordNotFound");
const method = z.enum(["cash", "upi", "bank", "other"], { message: "payments.errors.chooseMethod" });
const amountPaise = z
  .number({ message: "payments.errors.amountRequired" })
  .int("payments.errors.amountRequired")
  .min(1, "payments.errors.amountMin")
  .max(1_000_000_000, "payments.errors.amountMax");
const note = z
  .string()
  .trim()
  .max(500, "payments.errors.noteTooLong")
  .nullish()
  .transform((v) => v || null);

const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "payments.errors.checkDetails";

function revalidateMember(memberId: string) {
  revalidatePath(`/members/${memberId}`);
  revalidatePath("/members");
  revalidatePath("/home");
}

const renewSchema = z.object({
  memberId: uuid,
  planId: uuid,
  startDate: isoDate,
  amountPaise,
  method,
  paidOn: isoDate.optional(), // omitted = today in IST at the moment of the request
  note,
  clientRequestId: uuid,
});

export async function renewMembership(input: z.input<typeof renewSchema>): Promise<ActionResult> {
  await requireBusiness();
  const parsed = renewSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const v = parsed.data;
  const supabase = await createServerSupabase();

  const { data: member, error: mErr } = await supabase.from("members").select("id, archived_at").eq("id", v.memberId).maybeSingle();
  if (mErr) return fail(GENERIC);
  if (!member) return fail("payments.errors.memberNotFound");
  if (member.archived_at) return fail("payments.errors.memberArchived");

  const plan = await getPlan(v.planId).catch(() => undefined);
  if (plan === undefined) return fail(GENERIC);
  if (!plan) return fail("payments.errors.planNotFound");
  if (plan.archivedAt) return fail("payments.errors.planArchived");

  // The end date is always derived here from the plan; the client never supplies it.
  const endDate = planEndDate(v.startDate, plan.durationValue, plan.durationUnit);
  const { data, error } = await supabase.rpc("renew_membership", {
    p_member_id: v.memberId,
    p_plan_id: plan.id,
    p_start_date: v.startDate,
    p_end_date: endDate,
    p_amount_paise: v.amountPaise,
    p_method: v.method,
    p_paid_on: v.paidOn ?? todayIST(),
    p_note: sqlNull(v.note),
    p_client_request_id: v.clientRequestId,
  });
  if (error || !data) return fail("payments.errors.saveFailed");
  revalidateMember(v.memberId);
  return { ok: true };
}

const paymentOnlySchema = z.object({
  subscriptionId: uuid,
  amountPaise,
  method,
  paidOn: isoDate.optional(),
  note,
  clientRequestId: uuid,
});

export async function recordPaymentOnly(input: z.input<typeof paymentOnlySchema>): Promise<ActionResult> {
  await requireBusiness();
  const parsed = paymentOnlySchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const v = parsed.data;
  const supabase = await createServerSupabase();

  const { data: sub, error: sErr } = await supabase
    .from("subscriptions")
    .select("id, member_id, cancelled_at")
    .eq("id", v.subscriptionId)
    .maybeSingle();
  if (sErr) return fail(GENERIC);
  if (!sub) return fail("payments.errors.periodNotFound");
  if (sub.cancelled_at) return fail("payments.errors.periodCancelledPay");
  const { data: member, error: mErr } = await supabase.from("members").select("id, archived_at").eq("id", sub.member_id).maybeSingle();
  if (mErr) return fail(GENERIC);
  if (!member) return fail("payments.errors.memberNotFound");
  if (member.archived_at) return fail("payments.errors.memberArchived");

  const { data, error } = await supabase.rpc("record_payment_only", {
    p_subscription_id: v.subscriptionId,
    p_amount_paise: v.amountPaise,
    p_method: v.method,
    p_paid_on: v.paidOn ?? todayIST(),
    p_note: sqlNull(v.note),
    p_client_request_id: v.clientRequestId,
  });
  if (error || !data) return fail("payments.errors.saveFailed");
  revalidateMember(sub.member_id);
  return { ok: true };
}

const voidSchema = z.object({
  paymentId: uuid,
  reason: z.string().trim().max(300, "payments.errors.reasonTooLong").nullish(),
  cancelSubscription: z.boolean(),
});

export async function voidPayment(input: z.input<typeof voidSchema>): Promise<ActionResult> {
  await requireBusiness();
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const v = parsed.data;
  const supabase = await createServerSupabase();

  const { data: pay, error: pErr } = await supabase
    .from("payments")
    .select("id, member_id, subscription_id, voided_at")
    .eq("id", v.paymentId)
    .maybeSingle();
  if (pErr) return fail(GENERIC);
  if (!pay) return fail("payments.errors.paymentNotFound");
  if (pay.voided_at) return fail("payments.errors.alreadyVoided");

  // Only the payment that created a membership period may cancel it; top-ups never do.
  let cancel = false;
  if (v.cancelSubscription) {
    const { data: first, error: fErr } = await supabase
      .from("payments")
      .select("id")
      .eq("subscription_id", pay.subscription_id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (fErr) return fail(GENERIC);
    cancel = first?.id === pay.id;
  }

  const { error } = await supabase.rpc("void_payment", {
    p_payment_id: pay.id,
    p_reason: sqlNull(v.reason || null),
    p_cancel_subscription: cancel,
  });
  if (error) return fail("payments.errors.voidFailed");
  revalidateMember(pay.member_id);
  return { ok: true };
}

const editSchema = z.object({
  subscriptionId: uuid,
  planId: uuid.nullish(),
  startDate: isoDate.nullish(),
  endDate: isoDate.nullish(),
  classesUsed: z.number().int("payments.errors.classesWhole").min(0, "payments.errors.classesNegative").max(100000).nullish(),
});

/** Null/omitted fields mean "keep as is". */
export async function editSubscription(input: z.input<typeof editSchema>): Promise<ActionResult> {
  await requireBusiness();
  const parsed = editSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const v = parsed.data;
  const supabase = await createServerSupabase();

  const { data: sub, error: sErr } = await supabase
    .from("subscriptions")
    .select("id, member_id, plan_id, kind, classes_total, classes_used, start_date, end_date, cancelled_at")
    .eq("id", v.subscriptionId)
    .maybeSingle();
  if (sErr) return fail(GENERIC);
  if (!sub) return fail("payments.errors.periodNotFound");
  if (sub.cancelled_at) return fail("payments.errors.periodCancelledEdit");

  const planChanged = !!v.planId && v.planId !== sub.plan_id;
  const startChanged = !!v.startDate && v.startDate !== sub.start_date;
  const endChanged = !!v.endDate && v.endDate !== sub.end_date;
  const usedChanged = v.classesUsed != null && v.classesUsed !== sub.classes_used;
  if (!planChanged && !startChanged && !endChanged && !usedChanged) return fail("payments.errors.nothingChanged");

  let kind = sub.kind;
  let classesTotal = sub.classes_total;
  if (planChanged) {
    const plan = await getPlan(v.planId!).catch(() => undefined);
    if (plan === undefined) return fail(GENERIC);
    if (!plan) return fail("payments.errors.planNotFound");
    if (plan.archivedAt) return fail("payments.errors.planArchived");
    kind = plan.kind;
    classesTotal = plan.kind === "class_pack" ? plan.classCount : null;
  }
  const start = v.startDate ?? sub.start_date;
  const end = v.endDate ?? sub.end_date;
  if (end < start) return fail("payments.errors.endBeforeStart");
  if (usedChanged && kind === "class_pack" && classesTotal !== null && v.classesUsed! > classesTotal) {
    return fail("payments.errors.packLimit", { total: classesTotal });
  }

  const { error } = await supabase.rpc("edit_subscription", {
    p_subscription_id: sub.id,
    p_plan_id: sqlNull(planChanged ? v.planId : null),
    p_start_date: sqlNull(startChanged ? v.startDate : null),
    p_end_date: sqlNull(endChanged ? v.endDate : null),
    p_classes_used: sqlNull(usedChanged ? v.classesUsed : null),
  });
  if (error) return fail("payments.errors.editFailed");
  revalidateMember(sub.member_id);
  return { ok: true };
}

const cancelSchema = z.object({
  subscriptionId: uuid,
  reason: z.string().trim().max(300, "payments.errors.reasonTooLong").nullish(),
});

export async function cancelSubscription(input: z.input<typeof cancelSchema>): Promise<ActionResult> {
  await requireBusiness();
  const parsed = cancelSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const v = parsed.data;
  const supabase = await createServerSupabase();

  const { data: sub, error: sErr } = await supabase
    .from("subscriptions")
    .select("id, member_id, cancelled_at")
    .eq("id", v.subscriptionId)
    .maybeSingle();
  if (sErr) return fail(GENERIC);
  if (!sub) return fail("payments.errors.periodNotFound");
  if (sub.cancelled_at) return fail("payments.errors.alreadyCancelled");

  const { error } = await supabase.rpc("cancel_subscription", { p_subscription_id: sub.id, p_reason: sqlNull(v.reason || null) });
  if (error) return fail("payments.errors.cancelFailed");
  revalidateMember(sub.member_id);
  return { ok: true };
}
