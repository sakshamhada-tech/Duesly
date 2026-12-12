import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { SUPABASE_URL } from "@/lib/supabase/env";
import { buildCsp, newNonce } from "@/lib/csp";

export async function proxy(request: NextRequest) {
  const nonce = newNonce();
  const csp = buildCsp(nonce, { dev: process.env.NODE_ENV === "development", supabaseUrl: SUPABASE_URL });
  // Next.js reads the nonce from the request's CSP header and adds it to its own scripts.
  const response = await updateSession(request, { "x-nonce": nonce, "Content-Security-Policy": csp });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
