"use client";

import type { ImportField } from "@/domain/importer";
import { useT } from "@/i18n/client";
import { inputClass, primaryBtn, secondaryBtn } from "./SourceStep";

const OPTIONS: ImportField[] = ["name", "phone", "plan", "start_date", "end_date", "classes_left", "ignore"];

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
  const t = useT();
  const field = (f: ImportField) => t(`importer.columns.field.${f}`);
  const missing = (["name", "phone"] as const).filter((f) => !mapping.includes(f)).map(field);
  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">{t("importer.columns.title")}</h1>
      <p className="text-sm text-muted-foreground">{t("importer.columns.lead")}</p>
      <ul className="space-y-3">
        {headers.map((h, i) => (
          <li key={i}>
            <label className="block text-sm font-medium">
              {t("importer.columns.whatIs", { column: h || t("importer.columns.columnN", { n: i + 1 }) })}
              <select
                className={inputClass}
                value={mapping[i]}
                onChange={(e) => onChange(mapping.map((m, j) => (j === i ? (e.target.value as ImportField) : m)))}
              >
                {OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {field(o)}
                  </option>
                ))}
              </select>
            </label>
            {sample[i] && <p className="mt-1 text-xs text-muted-foreground">{t("importer.columns.example", { value: sample[i] })}</p>}
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <p role="alert" className="text-sm text-destructive">
          {missing.length === 1
            ? t("importer.columns.missingOne", { field: missing[0] })
            : t("importer.columns.missingTwo", { first: missing[0], second: missing[1] })}
        </p>
      )}
      <button type="button" className={primaryBtn} disabled={missing.length > 0} onClick={onNext}>
        {t("importer.continue")}
      </button>
      <button type="button" className={secondaryBtn} onClick={onBack}>
        {t("importer.back")}
      </button>
    </section>
  );
}
