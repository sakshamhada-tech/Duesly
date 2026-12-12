"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { SITE_URL } from "@/lib/supabase/env";

export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setBusy(true);
    setFailed(false);
    const supabase = createBrowserSupabase();
    const siteUrl = SITE_URL || window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${siteUrl}/auth/callback` },
    });
    if (error) {
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={signIn}
        disabled={busy}
        className="flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60"
      >
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          We could not reach Google. Please try again.
        </p>
      )}
    </div>
  );
}
