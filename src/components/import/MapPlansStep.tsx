"use client";

import type { Plan } from "@/domain/types";
import { useT } from "@/i18n/client";
import { inputClass, primaryBtn, secondaryBtn } from "./SourceStep";

export type ImportPlan = Pick<Plan, "id" | "name" | "kind" | "classCount" | "durationValue" | "durationUnit">;

export function MapPlansStep({
  plans,
  values,
  planMap,
  defaultPlanId,
  onChange,
  onDefault,
  onBack,
  onNext,
}: {
  plans: ImportPlan[];
  values: string[];
  planMap: Record<string, string>;
  defaultPlanId: string | null;
  onChange: (value: string, planId: string) => void;
  onDefault: (planId: string | null) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const t = useT();
  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">{t("importer.plans.title")}</h1>
      {values.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("importer.plans.noPlanColumn")}</p>
      ) : (
        <p className="text-sm text-muted-foreground">{t("importer.plans.lead")}</p>
      )}
      <ul className="space-y-3">
        {values.map((v) => (
          <li key={v}>
            <label className="block text-sm font-medium">
              {t("importer.plans.planFor", { value: v })}
              <select className={inputClass} value={Object.hasOwn(planMap, v) ? planMap[v] : ""} onChange={(e) => onChange(v, e.target.value)}>
                <option value="">{t("importer.plans.notMatched")}</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>
      <label className="block text-sm font-medium">
        {t("importer.plans.defaultLabel")}
        <select className={inputClass} value={defaultPlanId ?? ""} onChange={(e) => onDefault(e.target.value || null)}>
          <option value="">{t("importer.plans.noPlan")}</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className={primaryBtn} onClick={onNext}>
        {t("importer.continue")}
      </button>
      <button type="button" className={secondaryBtn} onClick={onBack}>
        {t("importer.back")}
      </button>
    </section>
  );
}
