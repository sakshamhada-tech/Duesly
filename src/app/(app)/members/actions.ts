"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { normalizeIndianPhone } from "@/domain/phone";
import { todayIST } from "@/domain/dates";

export type FormState = { error: string | null; values?: Record<string, string> };

/** Echo submitted text back so a failed submit does not clear the form. */
function echo(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ["name", "phone", "notes"]) {
    const v = formData.get(k);
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

const INVALID_PHONE = "Please enter a valid 10-digit Indian mobile number";
const DUPLICATE = "A member with this phone already exists";

const memberSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Please enter the member's name").max(100, "That name is too long"),
  phone: z.string().trim().min(1, INVALID_PHONE).max(30, INVALID_PHONE),
  notes: z.string().trim().max(1000, "Notes are too long").optional(),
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
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the details and try again." };
  const phone = normalizeIndianPhone(parsed.data.phone);
  if (!phone) return { ok: false, error: INVALID_PHONE };
  return { ok: true, data: { ...parsed.data, phone, notes: parsed.data.notes || null } };
}

export async function createMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const business = await requireBusiness();
  const r = readMember(formData);
  if (!r.ok) return { error: r.error, values: echo(formData) };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("members")
    .insert({ business_id: business.id, name: r.data.name, phone_e164: r.data.phone, notes: r.data.notes, joined_on: todayIST() })
    .select("id")
    .single();
  if (error) return { error: error.code === "23505" ? DUPLICATE : "We could not add this member. Please try again.", values: echo(formData) };
  revalidatePath("/members");
  redirect(`/members/${data.id}`);
}

export async function updateMember(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireBusiness();
  const r = readMember(formData);
  if (!r.ok) return { error: r.error, values: echo(formData) };
  if (!r.data.id) return { error: "We could not find this member." };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("members")
    .update({ name: r.data.name, phone_e164: r.data.phone, notes: r.data.notes })
    .eq("id", r.data.id)
    .select("id");
  if (error) return { error: error.code === "23505" ? DUPLICATE : "We could not save the changes. Please try again.", values: echo(formData) };
  if (!data || data.length === 0) return { error: "We could not find this member." };
  revalidatePath("/members");
  redirect(`/members/${r.data.id}`);
}

export async function archiveMember(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireBusiness();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "We could not find this member." };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("members")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id.data)
    .is("archived_at", null)
    .select("id");
  if (error) return { error: "We could not archive this member. Please try again." };
  if (!data || data.length === 0) return { error: "We could not find this member. They may already be archived." };
  revalidatePath("/members");
  redirect("/members");
}
