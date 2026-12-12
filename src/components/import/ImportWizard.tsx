"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Papa from "papaparse";
import { guessMapping, importSizeError, MAX_IMPORT_ROWS, parseTable, planImport, projectToMapped, type ImportField } from "@/domain/importer";
import { todayIST } from "@/domain/dates";
import { commitImport } from "@/app/(app)/settings/import/actions";
import { SourceStep, primaryBtn, secondaryBtn } from "./SourceStep";
import { MapColumnsStep } from "./MapColumnsStep";
import { MapPlansStep, type ImportPlan } from "./MapPlansStep";
import { PreviewStep } from "./PreviewStep";

type Table = { headers: string[]; rows: string[][]; rowNumbers: number[]; fromContacts: boolean };
type Done = { created: number; skipped: number; failures: { rowIndex: number; errors: string[] }[] };

/** Spreadsheet formulas in a downloaded CSV: neutralise cells that start with = or @ (or a +/- that is not a phone/number). */
function safeCell(v: string): string {
  return /^[=@]|^[+-](?![\d\s()-]*$)/.test(v) ? `'${v}` : v;
}

export function ImportWizard({
  plans,
  existingPhones,
  fromOnboarding,
}: {
  plans: ImportPlan[];
  existingPhones: string[];
  fromOnboarding: boolean;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [table, setTable] = useState<Table | null>(null);
  const [mapping, setMapping] = useState<ImportField[]>([]);
  const [planMap, setPlanMap] = useState<Record<string, string>>({});
  const [defaultPlanId, setDefaultPlanId] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const submitting = useRef(false);

  function load(t: Table) {
    if (t.rows.length === 0) return setSourceError("We could not find any member rows. The first row should be the column headings.");
    if (t.rows.length > MAX_IMPORT_ROWS) {
      return setSourceError(`That list has ${t.rows.length} rows. Please import at most ${MAX_IMPORT_ROWS} at a time.`);
    }
    setSourceError(null);
    setTable(t);
    setMapping(guessMapping(t.headers));
    setPlanMap({});
    setDefaultPlanId(null);
    setStep(2);
  }

  const planValues = useMemo(() => {
    if (!table) return [];
    const i = mapping.indexOf("plan");
    if (i < 0) return [];
    return [...new Set(table.rows.map((r) => (r[i] ?? "").trim()).filter(Boolean))];
  }, [table, mapping]);

  function goToPlans() {
    // Pre-match values to plans whose names are alike; the owner can change any of them.
    const next: Record<string, string> = {};
    for (const v of planValues) {
      const lv = v.toLowerCase();
      const hit =
        plans.find((p) => p.name.toLowerCase() === lv) ??
        plans.find((p) => p.name.toLowerCase().includes(lv) || lv.includes(p.name.toLowerCase()));
      next[v] = Object.hasOwn(planMap, v) ? planMap[v] : (hit?.id ?? "");
    }
    setPlanMap(next);
    setStep(3);
  }

  const cleanPlanMap = useMemo(
    () => Object.fromEntries(Object.entries(planMap).filter(([, id]) => id !== "")),
    [planMap],
  );

  const results = useMemo(
    () =>
      step === 4 && table
        ? planImport(table.rows, {
            mapping,
            planMap: cleanPlanMap,
            defaultPlanId,
            plans: plans.map((p) => ({ ...p, pricePaise: 0, archivedAt: null })),
            existingPhones: new Set(existingPhones),
            today: todayIST(),
          })
        : [],
    [step, table, mapping, cleanPlanMap, defaultPlanId, plans, existingPhones],
  );

  const rowLabel = (rowIndex: number) =>
    table?.fromContacts ? `Contact ${rowIndex + 1}` : `Row ${table?.rowNumbers[rowIndex] ?? rowIndex + 2}`;

  async function onImport() {
    if (!table || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      // Send only the mapped columns: whole spreadsheets can exceed the request size limit.
      const slim = projectToMapped(table.rows, mapping);
      const tooBig = importSizeError(slim.rows, slim.mapping);
      if (tooBig) return setError(tooBig);
      const out = await commitImport({ rows: slim.rows, mapping: slim.mapping, planMap: cleanPlanMap, defaultPlanId });
      if (!out.ok) return setError(out.error);
      setDone({ created: out.created, skipped: out.skipped, failures: out.failures });
    } catch {
      setError("Something went wrong, so nothing was confirmed. Please check your members list before trying again.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const problemsUrl = useMemo(() => {
    if (!done || !table || done.failures.length === 0) return null;
    const header = [...table.headers, "Row", "Problem"];
    const lines = done.failures.map((f) => [
      ...table.rows[f.rowIndex].map(safeCell),
      table.fromContacts ? `Contact ${f.rowIndex + 1}` : String(table.rowNumbers[f.rowIndex]),
      f.errors.join("; "),
    ]);
    const csv = Papa.unparse([header, ...lines]);
    return URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  }, [done, table]);

  if (done) {
    const n = done.created;
    return (
      <section className="space-y-5">
        <h1 className="text-xl font-semibold tracking-tight">Import finished</h1>
        <p data-testid="import-result" className="text-lg font-medium">
          Imported {n} {n === 1 ? "member" : "members"} · {done.skipped} skipped
        </p>
        {problemsUrl && (
          <a href={problemsUrl} download="rows-with-problems.csv" className={secondaryBtn}>
            Download rows with problems (CSV)
          </a>
        )}
        <Link href={fromOnboarding ? "/home" : "/members"} className={primaryBtn}>
          {fromOnboarding ? "Go to Home" : "View members"}
        </Link>
      </section>
    );
  }

  const planNames = Object.fromEntries(plans.map((p) => [p.id, p.name]));

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Step {step} of 4 · Import members</p>
      {step === 1 && (
        <>
          <SourceStep
            onText={(text) => load({ ...parseTable(text), fromContacts: false })}
            onContacts={(rows) =>
              load({ headers: ["Name", "Phone"], rows, rowNumbers: rows.map((_, i) => i + 1), fromContacts: true })
            }
          />
          {sourceError && (
            <p role="alert" className="text-sm text-destructive">
              {sourceError}
            </p>
          )}
        </>
      )}
      {step === 2 && table && (
        <MapColumnsStep
          headers={table.headers}
          sample={table.rows[0] ?? []}
          mapping={mapping}
          onChange={setMapping}
          onBack={() => setStep(1)}
          onNext={goToPlans}
        />
      )}
      {step === 3 && (
        <MapPlansStep
          plans={plans}
          values={planValues}
          planMap={planMap}
          defaultPlanId={defaultPlanId}
          onChange={(v, id) => setPlanMap((m) => ({ ...m, [v]: id }))}
          onDefault={setDefaultPlanId}
          onBack={() => setStep(2)}
          onNext={() => setStep(4)}
        />
      )}
      {step === 4 && (
        <PreviewStep
          results={results}
          label={rowLabel}
          planNames={planNames}
          busy={busy}
          error={error}
          onBack={() => setStep(3)}
          onImport={onImport}
        />
      )}
    </div>
  );
}
