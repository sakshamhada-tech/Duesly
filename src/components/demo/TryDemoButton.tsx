"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { secureDemoSession } from "@/app/demo/actions";
import { useT } from "@/i18n/client";

/**
 * Starts a private demo gym. Signs in anonymously from the browser, so Supabase's
 * per-address limit counts each visitor (not our server), then seeds the demo.
 */
export function TryDemoButton() {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: signInError } = await supabase.auth.signInAnonymously();
    if (signInError) {
      setBusy(false);
      setError(t("signin.errors.demo"));
      return;
    }
    const { error: rpcError } = await supabase.rpc("create_demo_business");
    if (rpcError) {
      await supabase.auth.signOut({ scope: "local" });
      setBusy(false);
      setError(t(rpcError.code === "P0001" ? "signin.errors.demoBusy" : "signin.errors.demo"));
      return;
    }
    await secureDemoSession(); // redirects to /home
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className="flex min-h-12 w-full items-center justify-center rounded-full border border-saffron/60 px-6 text-[0.9rem] font-semibold text-saffron transition-colors outline-none hover:bg-saffron/10 focus-visible:ring-3 focus-visible:ring-saffron disabled:opacity-60"
      >
        {busy ? t("demo.starting") : t("demo.tryDemo")}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
