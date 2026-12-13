"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_NAMES } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";
import { useLocale, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Settings: choose the app's language (English, हिन्दी, ಕನ್ನಡ). */
export function LanguageSetting() {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="rounded-2xl bg-card p-4 shadow-card">
      <p id="language-label" className="mb-3 font-medium">
        {t("common.language")}
      </p>
      <div role="radiogroup" aria-labelledby="language-label" className={cn("grid grid-cols-3 gap-1 rounded-xl bg-muted p-1", pending && "opacity-60")}>
        {LOCALES.map((l) => {
          const selected = l === locale;
          return (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={selected}
              lang={l}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await setLocale(l);
                  router.refresh();
                })
              }
              className={cn(
                "min-h-11 rounded-lg px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {LOCALE_NAMES[l]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
