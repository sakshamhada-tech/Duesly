"use client";

import { useEffect } from "react";

/** Registers the app-shell service worker (public/sw.js). Dev builds get a mode flag so the worker skips asset caching. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const url = process.env.NODE_ENV === "production" ? "/sw.js" : "/sw.js?mode=dev";
    navigator.serviceWorker.register(url, { scope: "/", updateViaCache: "none" }).catch(() => {
      // Installing is a nice-to-have; the app works without it.
    });
  }, []);
  return null;
}
