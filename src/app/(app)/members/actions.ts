"use server";

import { ACCOUNT_FIELD } from "@/lib/account";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBusiness, requireSameBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { normalizeIndianPhone } from "@/domain/phone";
import { todayIST } from "@/domain/dates";
import { ERASED_MEMBER_NAME } from "@/lib/memberDisplay";
import { getT } from "@/i18n/server";

export type FormState = {
  error: string | null;
  values?: Record<string, string>;
  /** Set when the phone belongs to an archived member who can be restored. */
  restore?: { id: string; name: string };
};

/** Echo submitted text back so a failed submit does not clear the form. */
function echo(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ["name", "phone", "notes"]) {
    const v = formData.get(k);
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

// Error messages are text keys, translated just before they are returned.
const INVALID_PHONE = "members.errors.invalidPhone";
const DUPLICATE = "members.errors.duplicate";

const memberSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "members.errors.nameRequired").max(100, "members.errors.nameTooLong"),
  phone: z.string().trim().min(1, INVALID_PHONE).max(30, INVALID_PHONE),
  notes: z.string().trim().max(1000, "members.errors.notesTooLong").optional(),
});

type Read = { ok: false; error: string } | { ok: true; data: { id?: string; name: string; phone: string; notes: string | null } };

function readMember(formData: FormData): Read {
  const idRaw = formData.get("id");
  const notes = formData.get("notes");
  const parsed = memberSchema.safeParse({
    id: typeof idRaw === "string" && idRaw ? idRaw : undefined,
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    notes: typeof notes === "string" ? notes : undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "members.errors.checkDetails" };
  const phone = normalizeIndianPhone(parsed.data.phone);
  if (!phone) return { ok: false, error: INVALID_PHONE };
  return { ok: true, data: { ...parsed.data, phone, notes: parsed.data.notes || null } };
}

export async function createMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const business = await requireSameBusiness(formData.get(ACCOUNT_FIELD));
  const r = readMember(formData);
  const { t } = await getT();
  if (!business) return { error: t("errors.accountChanged"), values: echo(formData) };
  if (!r.ok) return { error: t(r.error), values: echo(formData) };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("members")
    .insert({ business_id: business.id, name: r.data.name, phone_e164: r.data.phone, notes: r.data.notes, joined_on: todayIST() })
    .select("id")
    .single();
  if (error) {
    if (error.code !== "23505") return { error: t("members.errors.addFailed"), values: echo(formData) };
    // The phone is taken: if the member is a returning, archived member, offer to restore them instead.
    const { data: existing, error: lookupError } = await supabase
      .from("members")
      .select("id, name, archived_at")
      .eq("phone_e164", r.data.phone)
      .maybeSingle();
    if (!lookupError && existing?.archived_at && existing.name !== ERASED_MEMBER_NAME) {
      return { error: t("members.errors.duplicateArchived"), values: echo(formData), restore: { id: existing.id, name: existing.name } };
    }
    return { error: t(DUPLICATE), values: echo(formData) };
  }
  revalidatePath("/members");
  redirect(`/members/${data.id}`);
}

export async function updateMember(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireBusiness();
  const r = readMember(formData);
  const { t } = await getT();
  if (!r.ok) return { error: t(r.error), values: echo(formData) };
  if (!r.data.id) return { error: t("members.errors.notFound") };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("members")
    .update({ name: r.data.name, phone_e164: r.data.phone, notes: r.data.notes })
    .eq("id", r.data.id)
    .select("id");
  if (error) return { error: error.code === "23505" ? t(DUPLICATE) : t("members.errors.saveFailed"), values: echo(formData) };
  if (!data || data.length === 0) return { error: t("members.errors.notFound") };
  revalidatePath("/members");
  redirect(`/members/${r.data.id}`);
}

export async function archiveMember(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireBusiness();
  const { t } = await getT();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: t("members.errors.notFound") };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("members")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id.data)
    .is("archived_at", null)
    .select("id");
  if (error) return { error: t("members.errors.archiveFailed") };
  if (!data || data.length === 0) return { error: t("members.errors.alreadyArchived") };
  revalidatePath("/members");
  redirect("/members");
}

export async function restoreMember(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireBusiness();
  const { t } = await getT();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: t("members.errors.notFound") };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("members")
    .update({ archived_at: null })
    .eq("id", id.data)
    .not("archived_at", "is", null)
    .neq("name", ERASED_MEMBER_NAME) // erased members cannot come back
    .select("id");
  if (error) return { error: t("members.errors.restoreFailed") };
  if (!data || data.length === 0) return { error: t("members.errors.alreadyRestored") };
  revalidatePath("/members");
  revalidatePath("/members/archived");
  revalidatePath("/home");
  redirect(`/members/${id.data}`);
}
