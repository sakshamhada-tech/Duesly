"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";

export type EraseResult = { ok: true } | { ok: false; error: string };

export async function eraseMember(input: { memberId: string; typedName: string }): Promise<EraseResult> {
  await requireBusiness();
  const p = z.object({ memberId: z.string().uuid(), typedName: z.string().max(200) }).safeParse(input);
  if (!p.success) return { ok: false, error: "We could not find this member." };
  const supabase = await createServerSupabase();
  const { data: member, error: readError } = await supabase.from("members").select("name").eq("id", p.data.memberId).maybeSingle();
  if (readError) return { ok: false, error: "We could not erase this member. Please try again." };
  if (!member) return { ok: false, error: "We could not find this member." };
  if (p.data.typedName.trim() !== member.name.trim()) return { ok: false, error: "The name does not match. Type the member's name exactly." };
  const { error } = await supabase.rpc("erase_member", { p_member_id: p.data.memberId });
  if (error) return { ok: false, error: "We could not erase this member. Please try again." };
  revalidatePath("/members");
  revalidatePath("/home");
  return { ok: true };
}
