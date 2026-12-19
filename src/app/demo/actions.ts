"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createServerSupabase } from "@/lib/supabase/server";
import { recordAcceptance } from "@/data/terms";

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
 * Called just before the browser starts a demo. Session cookies are HttpOnly, so a leftover one
 * (e.g. from a demo deleted by the 24-hour clean-up) can't be replaced by the browser and would
 * hide the new demo session. Clears them, unless a real owner is signed in ("owner").
 */
export async function prepareDemoStart(): Promise<"ok" | "owner"> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user && !user.is_anonymous) return "owner";
  const store = await cookies();
  for (const c of store.getAll()) {
    if (c.name.startsWith("sb-") && !c.name.endsWith("-code-verifier")) store.delete(c.name);
  }
  return "ok";
}

/**
 * Called right after the browser starts a demo. The browser had to sign in (so Supabase's
 * per-address limit applies to the visitor, not to our server); this re-saves the session
 * from the server so its cookie is HttpOnly like every other session.
 */
export async function secureDemoSession(agreed = false): Promise<void> {
  const supabase = await demoClient();
  // The visitor ticked "I agree" before starting; without it the app asks on /agree.
  if (agreed === true) await recordAcceptance();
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
