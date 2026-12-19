"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { normalizeIndianPhone } from "@/domain/phone";
import { getT } from "@/i18n/server";

export type DemoPhoneState = { error: string } | { ok: true } | null;

/** Demo only: the visitor's own WhatsApp number, which the demo's reminder links then open. */
export async function setDemoPhone(_prev: DemoPhoneState, formData: FormData): Promise<DemoPhoneState> {
  const { t } = await getT();
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.is_anonymous) return { error: t("demoSend.failed") }; // real owners never get here
  const raw = String(formData.get("phone") ?? "").slice(0, 30);
  const phone = normalizeIndianPhone(raw);
  if (!phone || !/^\+91[6-9]\d{9}$/.test(phone)) return { error: t("importer.problem.badPhone") };
  const { error } = await supabase.rpc("set_demo_phone", { p_phone: phone });
  if (error) return { error: t("demoSend.failed") };
  revalidatePath("/", "layout");
  return { ok: true };
}
