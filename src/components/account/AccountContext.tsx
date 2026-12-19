"use client";

import { createContext, useContext, useEffect } from "react";
import { currentAccountId } from "@/app/(app)/accountActions";
import { ACCOUNT_FIELD } from "@/lib/account";

const AccountContext = createContext<string | null>(null);

/** The business this page was rendered for. */
export function useAccountId(): string | null {
  return useContext(AccountContext);
}

/** Hidden field for forms whose action creates or overwrites account data (checked by requireSameBusiness). */
export function AccountField() {
  return <input type="hidden" name={ACCOUNT_FIELD} value={useAccountId() ?? ""} />;
}

/**
 * Provides the page's business id, and reloads the tab when it comes back into view signed in
 * to a different account (or signed out) — e.g. after switching accounts in another tab.
 */
export function AccountProvider({ businessId, children }: { businessId: string; children: React.ReactNode }) {
  useEffect(() => {
    let checking = false;
    async function check() {
      if (document.visibilityState !== "visible" || checking) return;
      checking = true;
      try {
        if ((await currentAccountId()) !== businessId) window.location.reload();
      } catch {
        // Offline or the server is unreachable: the server-side check still refuses stale writes.
      } finally {
        checking = false;
      }
    }
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) void check();
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", onShow);
    };
  }, [businessId]);
  return <AccountContext.Provider value={businessId}>{children}</AccountContext.Provider>;
}
