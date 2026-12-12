"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Development-only email/password sign-in used by the e2e tests.
 * Hard-disabled in production builds; production uses Google only.
 */
export async function devSignIn(formData: FormData): Promise<void> {
  if (process.env.NODE_ENV === "production") redirect("/login");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=dev");
  redirect("/home");
}
