"use client";

import { createContext, useContext, useMemo } from "react";
import type { Locale } from "./config";
import type { Messages } from "./messages";
import { makeT, type T } from "./translate";

const I18nContext = createContext<{ locale: Locale; t: T } | null>(null);

/** Set once in the root layout with the request's language and its text. */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, t: makeT(locale, messages) }), [locale, messages]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT must be used inside I18nProvider");
  return ctx;
}

/** For client components: `const t = useT();` */
export function useT(): T {
  return useI18n().t;
}
export function useLocale(): Locale {
  return useI18n().locale;
}
