"use client";

import type { ImportProblem, ImportRowResult } from "@/domain/importer";
import { formatDateIN } from "@/domain/dates";
import { useLocale, useT } from "@/i18n/client";
import { primaryBtn, secondaryBtn } from "./SourceStep";

export function PreviewStep({
  results,
  label,
  problemText,
  planNames,
  busy,
  error,
  onBack,
  onImport,
}: {
  results: ImportRowResult[];
  /** Owner-facing name of a row, e.g. "Row 4". */
  label: (rowIndex: number) => string;
  /** Owner-facing text of one problem, in their language. */
  problemText: (p: ImportProblem) => string;
  planNames: Record<string, string>;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onImport: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const ok = results.filter((r) => r.ok);
  const bad = results.filter((r) => !r.ok);
  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">{t("importer.preview.title")}</h1>
      <p data-testid="preview-summary" className="text-base font-medium">
        {t("importer.preview.summary", { ready: ok.length, problems: bad.length })}
      </p>
      {bad.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">{t("importer.preview.problemsHeading")}</h3>
          <ul className="space-y-2" aria-label={t("importer.preview.problemsList")}>
            {bad.map((r) => (
              <li key={r.rowIndex} className="rounded-xl border border-destructive/40 bg-card px-3 py-2 text-sm">
                <span className="font-medium">{label(r.rowIndex)}:</span> {r.errors.map(problemText).join("; ")}
              </li>
            ))}
          </ul>
        </div>
      )}
      {ok.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">{t("importer.preview.readyHeading")}</h3>
          <ul className="space-y-2" aria-label={t("importer.preview.readyList")}>
            {ok.slice(0, 50).map((r) => (
              <li key={r.rowIndex} className="rounded-xl bg-card px-3 py-2 shadow-card text-sm">
                <span className="font-medium">{r.member?.name}</span>
                <span className="text-muted-foreground">
                  {" "}
                  ·{" "}
                  {r.subscription
                    ? t("importer.preview.planEnds", {
                        plan: planNames[r.subscription.planId] ?? t("importer.preview.planFallback"),
                        date: formatDateIN(r.subscription.endDate, locale),
                      })
                    : t("importer.preview.noPlan")}
                </span>
              </li>
            ))}
          </ul>
          {ok.length > 50 && <p className="text-sm text-muted-foreground">{t("importer.preview.more", { count: ok.length - 50 })}</p>}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button type="button" className={primaryBtn} disabled={busy || ok.length === 0} onClick={onImport}>
        {busy ? t("importer.preview.importing") : t("importer.preview.importButton", { count: ok.length })}
      </button>
      <button type="button" className={secondaryBtn} disabled={busy} onClick={onBack}>
        {t("importer.back")}
      </button>
    </section>
  );
}
