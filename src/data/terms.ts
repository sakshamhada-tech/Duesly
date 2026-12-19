import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { TERMS_VERSION } from "@/lib/legal";

/** Short-lived cookie that carries the sign-in page's tick through Google's sign-in. */
export const AGREE_COOKIE = "duesly-agreed";

/** Records that the signed-in user agreed to the current Terms of Use and Privacy Policy. */
export async function recordAcceptance(): Promise<boolean> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("accept_terms", { p_version: TERMS_VERSION });
  return !error;
}

/** Sends a signed-in user who hasn't agreed to the current version to /agree first. */
export async function requireTermsAccepted(next: string): Promise<void> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("has_accepted_terms", { p_version: TERMS_VERSION });
  if (error || data !== true) redirect(`/agree?next=${encodeURIComponent(next)}`);
}
