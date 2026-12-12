/**
 * Public configuration, cleaned of whitespace and invisible characters a copy-paste can add
 * (a stray U+2028 after the key once broke every sign-in on Vercel). These values are public
 * by design: never put a secret or service-role key in a NEXT_PUBLIC_ variable.
 */
const INVISIBLE = /[\s​-‍⁠﻿]/g;

export function cleanEnv(value: string | undefined): string {
  return (value ?? "").replace(INVISIBLE, "");
}

// Literal process.env.NEXT_PUBLIC_* reads so Next.js inlines them into the browser bundle.
export const SUPABASE_URL = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const SITE_URL = cleanEnv(process.env.NEXT_PUBLIC_SITE_URL).replace(/\/+$/, "");

/**
 * Session cookies written by the server. HttpOnly: page scripts never need the session (only the
 * server reads it), so an injected script cannot steal it. Secure in production (HTTPS only).
 * The browser client only writes the short-lived sign-in verifier cookie, which must stay readable.
 */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
