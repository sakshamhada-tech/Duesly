"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { prepareDemoStart, secureDemoSession } from "@/app/demo/actions";
import { anonymousSignInArgs } from "@/domain/demo";
import { TURNSTILE_SITE_KEY } from "@/lib/captcha";
import { Turnstile } from "@/components/demo/Turnstile";
import { useT } from "@/i18n/client";
import { useAgreed } from "@/components/legal/AgreeCheckbox";

/**
 * Starts a private demo gym. Signs in anonymously from the browser, so Supabase's
 * per-address limit counts each visitor (not our server), then seeds the demo.
 * With a Turnstile site key set, a CAPTCHA answer goes with the sign-in.
 */
export function TryDemoButton() {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [round, setRound] = useState(0); // remounts the check: each answer works once
  const needsCheck = TURNSTILE_SITE_KEY !== null;
  const agreed = useAgreed();

  function fail(key: string) {
    setBusy(false);
    setError(t(key));
    setToken(null);
    setRound((r) => r + 1);
  }

  async function start() {
    if (!agreed || (needsCheck && !token)) return;
    setBusy(true);
    setError(null);
    if ((await prepareDemoStart()) === "owner") {
      router.push("/home"); // a real owner is signed in: never swap them into a demo
      return;
    }
    const supabase = createBrowserSupabase();
    const { error: signInError } = await supabase.auth.signInAnonymously(anonymousSignInArgs(token));
    if (signInError) return fail("signin.errors.demo");
    const { error: rpcError } = await supabase.rpc("create_demo_business");
    if (rpcError) {
      await supabase.auth.signOut({ scope: "local" });
      return fail(rpcError.code === "P0001" ? "signin.errors.demoBusy" : "signin.errors.demo");
    }
    await secureDemoSession(true); // records the agreement, then redirects to /home
  }

  const waiting = needsCheck && !token;
  return (
    <div className="space-y-2">
      {TURNSTILE_SITE_KEY && <Turnstile key={round} siteKey={TURNSTILE_SITE_KEY} onToken={setToken} />}
      <button
        type="button"
        onClick={start}
        disabled={busy || waiting || !agreed}
        className="flex min-h-12 w-full items-center justify-center rounded-full border border-saffron/60 px-6 text-[0.9rem] font-semibold text-saffron transition-colors outline-none hover:bg-saffron/10 focus-visible:ring-3 focus-visible:ring-saffron disabled:opacity-60"
      >
        {busy ? t("demo.starting") : waiting ? t("demo.checking") : t("demo.tryDemo")}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
