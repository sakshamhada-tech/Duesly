"use client";

import type { ImportField } from "@/domain/importer";
import { inputClass, primaryBtn, secondaryBtn } from "./SourceStep";

const OPTIONS: { value: ImportField; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "phone", label: "Phone" },
  { value: "plan", label: "Plan" },
  { value: "start_date", label: "Start date" },
  { value: "end_date", label: "End date" },
  { value: "classes_left", label: "Classes left" },
  { value: "ignore", label: "Skip this column" },
];

export function MapColumnsStep({
  headers,
  sample,
  mapping,
  onChange,
  onBack,
  onNext,
}: {
  headers: string[];
  sample: string[];
  mapping: ImportField[];
  onChange: (m: ImportField[]) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const missing = [
    mapping.includes("name") ? null : "Name",
    mapping.includes("phone") ? null : "Phone",
  ].filter(Boolean);
  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">Match your columns</h1>
      <p className="text-sm text-muted-foreground">We guessed what each column is. Change any that look wrong.</p>
      <ul className="space-y-3">
        {headers.map((h, i) => (
          <li key={i}>
            <label className="block text-sm font-medium">
              {`What is "${h || `Column ${i + 1}`}"?`}
              <select
                className={inputClass}
                value={mapping[i]}
                onChange={(e) => onChange(mapping.map((m, j) => (j === i ? (e.target.value as ImportField) : m)))}
              >
                {OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            {sample[i] && <p className="mt-1 text-xs text-muted-foreground">e.g. {sample[i]}</p>}
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <p role="alert" className="text-sm text-destructive">
          Please choose a column for {missing.join(" and ")}.
        </p>
      )}
      <button type="button" className={primaryBtn} disabled={missing.length > 0} onClick={onNext}>
        Continue
      </button>
      <button type="button" className={secondaryBtn} onClick={onBack}>
        Back
      </button>
    </section>
  );
}
