"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { AGREE_COOKIE, recordAcceptance } from "@/data/terms";
import { safeNextPath, TERMS_VERSION } from "@/lib/legal";
import { getT } from "@/i18n/server";

/**
 * Called when the visitor ticks the box and taps "Continue with Google". The account doesn't exist
 * yet, so the tick rides in a 10-minute HttpOnly cookie and /auth/callback records it.
 */
export async function rememberAgreement(): Promise<void> {
  (await cookies()).set(AGREE_COOKIE, TERMS_VERSION, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // sent on the top-level redirect back from Google
    path: "/auth/callback",
    maxAge: 600,
  });
}

export type AgreeState = { error: string } | null;

/** The /agree form: records the agreement and continues to where the user was going. */
export async function agreeToTerms(_prev: AgreeState, formData: FormData): Promise<AgreeState> {
  const { t } = await getT();
  if (formData.get("agree") !== "on") return { error: t("legal.agree.required") };
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!(await recordAcceptance())) return { error: t("errors.generic") };
  redirect(safeNextPath(formData.get("next")));
}
