import { createClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";
import { TERMS_VERSION } from "../../../src/lib/legal";

export const E2E_EMAIL = process.env.E2E_EMAIL ?? "e2e@duesly.test";
export const E2E_PASSWORD = process.env.E2E_PASSWORD ?? "e2e-test-password-123";

// Local stack defaults (public demo keys printed by `supabase status`); override via env.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";

/**
 * Make sure the e2e user exists. Deleting the account deletes the sign-in record too, so after a
 * delete the user is signed up again (the local stack auto-confirms email sign-ups).
 */
export async function ensureUser(email = E2E_EMAIL): Promise<void> {
  const supabase = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { error } = await supabase.auth.signInWithPassword({ email, password: E2E_PASSWORD });
  if (error) {
    const { error: signUpError } = await supabase.auth.signUp({ email, password: E2E_PASSWORD });
    if (signUpError) throw signUpError;
  }
  // Test users have agreed to the current Terms (tests/e2e/legal.spec.ts covers the /agree step).
  const { error: agreeError } = await supabase.rpc("accept_terms", { p_version: TERMS_VERSION });
  if (agreeError) throw agreeError;
  await supabase.auth.signOut({ scope: "local" });
}

/** Delete the e2e user's business (as that user) so a test starts from "no business". */
export async function resetBusiness(email = E2E_EMAIL): Promise<void> {
  await ensureUser(email);
  const supabase = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: E2E_PASSWORD,
  });
  if (signInError) throw signInError;
  // Errors with "no business for caller" when there is nothing to delete; that is fine.
  // Deleting also removes the sign-in record, so put the user back for the test.
  const { error } = await supabase.rpc("delete_business");
  await supabase.auth.signOut({ scope: "local" });
  if (!error) await ensureUser(email);
}

/** Ticks "I agree to the Terms of Use and Privacy Policy" on the sign-in page. */
export async function tickAgree(page: Page): Promise<void> {
  await page.getByRole("checkbox", { name: /I have read and agree/ }).filter({ visible: true }).check();
}

/** Sign in through the development-only email/password form on /login. */
export async function signIn(page: Page, email = E2E_EMAIL): Promise<void> {
  await ensureUser(email);
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Dev sign in" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

/** Sign in and make sure the e2e user has a business (created through the onboarding UI if missing). */
export async function ensureBusiness(page: Page, name = "FitZone", email = E2E_EMAIL): Promise<void> {
  await signIn(page, email);
  await page.goto("/home");
  await page.waitForURL(/\/(home|onboarding)$/);
  if (!new URL(page.url()).pathname.startsWith("/onboarding")) return;
  await page.getByLabel("Business name").fill(name);
  await page.getByRole("radio", { name: "Gym" }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await page.waitForURL(/\/home/);
}

/** Set the e2e business's UPI ID (as that user, through RLS). */
export async function setUpiId(upi: string): Promise<void> {
  const supabase = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: E2E_EMAIL, password: E2E_PASSWORD });
  if (signInError) throw signInError;
  const { data: biz, error: readError } = await supabase.from("businesses").select("id").limit(1).single();
  if (readError) throw readError;
  const { error } = await supabase.from("businesses").update({ upi_id: upi }).eq("id", biz.id);
  if (error) throw error;
  await supabase.auth.signOut({ scope: "local" }); // global would revoke the browser session
}
