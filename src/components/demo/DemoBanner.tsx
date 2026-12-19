"use client";

import { resetDemo, endDemo } from "@/app/demo/actions";
import { useT } from "@/i18n/client";

/** Shown on every app page while a visitor is in the demo gym. */
export function DemoBanner() {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-saffron px-4 py-2 text-sm text-saffron-foreground">
      <p className="basis-full font-medium sm:basis-auto sm:flex-1">{t("demo.banner")}</p>
      <form
        action={resetDemo}
        onSubmit={(e) => {
          if (!window.confirm(t("demo.resetConfirm"))) e.preventDefault();
        }}
      >
        <button type="submit" className="min-h-9 rounded-full border border-saffron-foreground/40 px-3 font-medium hover:bg-black/5">
          {t("demo.reset")}
        </button>
      </form>
      <form action={endDemo}>
        <button type="submit" className="min-h-9 rounded-full bg-[#1E2A4A] px-3 font-semibold text-[#FAF7F2] hover:opacity-90">
          {t("demo.startReal")}
        </button>
      </form>
    </div>
  );
}
