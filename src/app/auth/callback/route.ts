import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createServerSupabase } from "@/lib/supabase/server";
import { AGREE_COOKIE, recordAcceptance } from "@/data/terms";
import { TERMS_VERSION } from "@/lib/legal";

/** Why sign-in failed, as shown on /login?error=<reason>. */
export type SignInFailure = "provider" | "no_code" | "verifier_missing" | "exchange";

/**
 * Logs one line to the server log (Vercel → Logs) describing a failed sign-in.
 * Only names and error codes are logged: never the auth code, tokens or cookie values.
 */
async function logFailure(reason: SignInFailure, request: NextRequest, detail: Record<string, unknown> = {}) {
  const cookieNames = (await cookies()).getAll().map((c) => c.name);
  console.error(
    "[auth/callback] sign-in failed",
    JSON.stringify({
      reason,
      ...detail,
      host: request.nextUrl.host,
      queryKeys: [...request.nextUrl.searchParams.keys()],
      hasVerifierCookie: cookieNames.some((n) => n.endsWith("-code-verifier")),
      authCookieCount: cookieNames.filter((n) => n.startsWith("sb-")).length,
    }),
  );
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/home";
  // Only allow same-site relative redirects.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/home";
  const fail = (reason: SignInFailure) => NextResponse.redirect(`${origin}/login?error=${reason}`);

  // Google or Supabase refused the sign-in and said why.
  const providerError = searchParams.get("error");
  if (providerError) {
    await logFailure("provider", request, {
      error: providerError,
      errorCode: searchParams.get("error_code"),
      description: searchParams.get("error_description"),
    });
    return fail("provider");
  }

  if (!code) {
    await logFailure("no_code", request);
    return fail("no_code");
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (!error) {
    // The visitor ticked "I agree" on the sign-in page before going to Google: record it now.
    const store = await cookies();
    if (store.get(AGREE_COOKIE)?.value === TERMS_VERSION) await recordAcceptance();
    store.delete({ name: AGREE_COOKIE, path: "/auth/callback" });
    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const reason: SignInFailure = error.code === "pkce_code_verifier_not_found" ? "verifier_missing" : "exchange";
  await logFailure(reason, request, { errorCode: error.code ?? null, status: error.status ?? null, message: error.message });
  return fail(reason);
}
