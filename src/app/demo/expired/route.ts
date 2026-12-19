import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * A demo visitor whose sample gym is gone (cleaned up, or the start was interrupted) still has
 * an anonymous sign-in. Server pages can't clear cookies, so they send the visitor here: end that
 * sign-in, then show sign-in. Without this, /login (signed in) and /home (no gym) would loop.
 */
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user && !user.is_anonymous) return NextResponse.redirect(new URL("/onboarding", request.url));
  if (user) await supabase.auth.signOut({ scope: "local" });
  return NextResponse.redirect(new URL("/login?error=demoExpired", request.url));
}
