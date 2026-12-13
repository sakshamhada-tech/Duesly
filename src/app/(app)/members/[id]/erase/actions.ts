"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { getT } from "@/i18n/server";

export type EraseResult = { ok: true } | { ok: false; error: string };

export async function eraseMember(input: { memberId: string; typedName: string }): Promise<EraseResult> {
  await requireBusiness();
  const { t } = await getT();
  const p = z.object({ memberId: z.string().uuid(), typedName: z.string().max(200) }).safeParse(input);
  if (!p.success) return { ok: false, error: t("members.errors.notFound") };
  const supabase = await createServerSupabase();
  const { data: member, error: readError } = await supabase.from("members").select("name").eq("id", p.data.memberId).maybeSingle();
  if (readError) return { ok: false, error: t("members.errors.eraseFailed") };
  if (!member) return { ok: false, error: t("members.errors.notFound") };
  if (p.data.typedName.trim() !== member.name.trim()) return { ok: false, error: t("members.errors.nameMismatch") };
  const { error } = await supabase.rpc("erase_member", { p_member_id: p.data.memberId });
  if (error) return { ok: false, error: t("members.errors.eraseFailed") };
  revalidatePath("/members");
  revalidatePath("/home");
  return { ok: true };
}
