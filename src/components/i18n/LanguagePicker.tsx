"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { LOCALES, LOCALE_NAMES } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";
import { useLocale, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** A compact language menu for the dark sign-in page. */
export function LanguagePicker({ className }: { className?: string }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <label
      className={cn(
        "relative inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 pl-3 pr-2 text-sm text-[#eceef5]/85 focus-within:ring-2 focus-within:ring-[#fbbf24]",
        pending && "opacity-60",
        className,
      )}
    >
      <Globe aria-hidden className="size-4" />
      <span className="sr-only">{t("common.chooseLanguage")}</span>
      <select
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          startTransition(async () => {
            await setLocale(next);
            router.refresh();
          });
        }}
        className="cursor-pointer appearance-none bg-transparent py-1 pr-1 outline-none [&>option]:text-black"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
