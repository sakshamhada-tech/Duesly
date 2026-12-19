import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";
import { SESSION_COOKIE_OPTIONS, SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

const PROTECTED_PREFIXES = ["/home", "/remind", "/members", "/attendance", "/settings", "/onboarding", "/agree"];

/** A redirect that keeps any session cookies Supabase just refreshed on `response`. */
export function redirectWithCookies(url: URL, from: NextResponse): NextResponse {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

/**
 * A signed-in visitor opening the sign-in page goes to the app. Only page visits (GET):
 * a server action posted from /login (the demo button) must reach its handler.
 */
export function shouldLeaveLogin(r: { signedIn: boolean; pathname: string; method: string }): boolean {
  return r.signedIn && r.pathname === "/login" && r.method === "GET";
}

/**
 * Refreshes the Supabase session cookies and redirects logged-out users away from app routes.
 * `extraRequestHeaders` (the CSP nonce) are forwarded to the page render.
 */
export async function updateSession(request: NextRequest, extraRequestHeaders: Record<string, string> = {}) {
  // Rebuilt after cookies change: request.cookies.set updates request.headers, which is copied here.
  const next = () => {
    const headers = new Headers(request.headers);
    for (const [k, v] of Object.entries(extraRequestHeaders)) headers.set(k, v);
    return NextResponse.next({ request: { headers } });
  };
  let response = next();

  const supabase = createServerClient<Database>(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      cookieOptions: SESSION_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = next();
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getUser() revalidates the token with Supabase Auth; never trust an unverified cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return redirectWithCookies(url, response);
  }
  if (shouldLeaveLogin({ signedIn: Boolean(user), pathname, method: request.method })) {
    const url = request.nextUrl.clone();
    url.pathname = "/home";
    url.search = "";
    return redirectWithCookies(url, response);
  }
  return response;
}
