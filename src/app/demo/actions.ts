"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";

/** The signed-in demo (anonymous) visitor's client, or a redirect to sign-in for anyone else. */
async function demoClient() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!user.is_anonymous) redirect("/home"); // real owners never touch demo actions
  return supabase;
}

/**
 * Called right after the browser starts a demo. The browser had to sign in (so Supabase's
 * per-address limit applies to the visitor, not to our server); this re-saves the session
 * from the server so its cookie is HttpOnly like every other session.
 */
export async function secureDemoSession(): Promise<void> {
  const supabase = await demoClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session) await supabase.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
  redirect("/home");
}

export type ResetState = { error: "wait" | "failed" } | null;

/** Deletes this visitor's demo and seeds a fresh one, exactly as it started. */
export async function resetDemo(): Promise<ResetState> {
  const supabase = await demoClient();
  const { error } = await supabase.rpc("reset_demo_business");
  // P0001: reset again within 30 seconds (the database refuses reset floods).
  if (error) return { error: error.code === "P0001" ? "wait" : "failed" };
  revalidatePath("/", "layout");
  redirect("/home");
}

/** Ends the demo: deletes the sample gym and the anonymous sign-in, then shows sign-in. */
export async function endDemo(): Promise<void> {
  const supabase = await demoClient();
  await supabase.rpc("delete_business");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
