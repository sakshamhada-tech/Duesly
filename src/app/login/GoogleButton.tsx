"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { SITE_URL } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";
import { GoogleMark } from "@/components/signin/GoogleMark";
import { useT } from "@/i18n/client";
import { useAgreed } from "@/components/legal/AgreeCheckbox";
import { rememberAgreement } from "@/app/agree/actions";

// Google's sign-in button styles (branding guidelines): light, and dark for dark surfaces.
const LIGHT = "border-[#dadce0] bg-white text-[#1f1f1f] hover:bg-[#f8f9fa]";
const DARK = "border-[#8e918f] bg-[#131314] text-[#e3e3e3] hover:bg-[#1f1f21]";

/** `dark` for navy surfaces; `auto` is light, or dark when the app theme is dark. */
export function GoogleButton({ variant = "auto" }: { variant?: "auto" | "dark" }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const agreed = useAgreed();

  async function signIn() {
    setBusy(true);
    setFailed(false);
    await rememberAgreement();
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
        disabled={busy || !agreed}
        className={cn(
          "flex min-h-12 w-full items-center justify-center gap-3 rounded-full border px-6 font-[Roboto,var(--font-sans)] text-[0.9rem] font-medium tracking-[0.25px] shadow-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60",
          variant === "dark" ? DARK : cn(LIGHT, "dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#1f1f21]"),
        )}
      >
        <GoogleMark />
        {busy ? t("signin.google.opening") : t("signin.google.continue")}
      </button>
      {failed && (
        <p role="alert" className={cn("text-sm", variant === "dark" ? "text-red-200" : "text-destructive")}>
          {t("signin.google.failed")}
        </p>
      )}
    </div>
  );
}
