"use client";

import type { ImportRowResult } from "@/domain/importer";
import { formatDateIN } from "@/domain/dates";
import { primaryBtn, secondaryBtn } from "./SourceStep";

export function PreviewStep({
  results,
  label,
  planNames,
  busy,
  error,
  onBack,
  onImport,
}: {
  results: ImportRowResult[];
  /** Owner-facing name of a row, e.g. "Row 4". */
  label: (rowIndex: number) => string;
  planNames: Record<string, string>;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onImport: () => void;
}) {
  const ok = results.filter((r) => r.ok);
  const bad = results.filter((r) => !r.ok);
  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">Check and import</h1>
      <p data-testid="preview-summary" className="text-base font-medium">
        {ok.length} ready to import · {bad.length} with problems
      </p>
      {bad.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Rows with problems (these will be skipped)</h3>
          <ul className="space-y-2" aria-label="Rows with problems">
            {bad.map((r) => (
              <li key={r.rowIndex} className="rounded-xl border border-destructive/40 bg-card px-3 py-2 text-sm">
                <span className="font-medium">{label(r.rowIndex)}:</span> {r.errors.join("; ")}
              </li>
            ))}
          </ul>
        </div>
      )}
      {ok.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Ready to import</h3>
          <ul className="space-y-2" aria-label="Ready to import">
            {ok.slice(0, 50).map((r) => (
              <li key={r.rowIndex} className="rounded-xl bg-card px-3 py-2 shadow-card text-sm">
                <span className="font-medium">{r.member?.name}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {r.subscription ? `${planNames[r.subscription.planId] ?? "Plan"}, ends ${formatDateIN(r.subscription.endDate)}` : "No plan"}
                </span>
              </li>
            ))}
          </ul>
          {ok.length > 50 && <p className="text-sm text-muted-foreground">and {ok.length - 50} more</p>}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button type="button" className={primaryBtn} disabled={busy || ok.length === 0} onClick={onImport}>
        {busy ? "Importing…" : `Import ${ok.length} ${ok.length === 1 ? "member" : "members"}`}
      </button>
      <button type="button" className={secondaryBtn} disabled={busy} onClick={onBack}>
        Back
      </button>
    </section>
  );
}
