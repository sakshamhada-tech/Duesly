"use client";

import { useT } from "@/i18n/client";

/** Plain-language fallback for a failed page load, with a retry button. */
export function RouteError({ retry }: { retry: () => void }) {
  const t = useT();
  return (
    <section role="alert" className="mx-auto w-full max-w-md space-y-4 px-5 py-10 text-center">
      <h2 className="text-xl font-semibold">{t("errors.route.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("errors.route.body")}</p>
      <button type="button" onClick={() => retry()} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground">
        {t("errors.route.retry")}
      </button>
    </section>
  );
}
