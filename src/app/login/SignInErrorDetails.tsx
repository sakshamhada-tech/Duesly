"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useT } from "@/i18n/client";

// The fragment is read once per page load and kept here, because it is removed from the address bar right after.
let capturedHash: string | null = null;
function readHash(): string {
  if (capturedHash === null) capturedHash = window.location.hash.replace(/^#/, "");
  return capturedHash;
}
const noSubscribe = () => () => {};

/**
 * Shows a short error code the owner can send to support. If Supabase put sign-in
 * details in the address fragment (#...), it lists only the names of those values,
 * then removes the fragment from the address bar so no token stays visible.
 */
export function SignInErrorDetails({ reason }: { reason: string }) {
  const t = useT();
  const hash = useSyncExternalStore(noSubscribe, readHash, () => "");

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  const hashKeys = hash ? [...new URLSearchParams(hash).keys()] : [];
  const code = hashKeys.length ? `${reason} · ${hashKeys.join(",")}` : reason;
  return <p className="text-xs opacity-80">{t("signin.errors.code", { code })}</p>;
}
