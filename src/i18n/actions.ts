"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, parseLocale } from "./config";

/** Save the chosen language for this browser. Unknown values are ignored. */
export async function setLocale(value: string): Promise<void> {
  const locale = parseLocale(value);
  if (!locale) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
