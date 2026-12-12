"use client";

import type { Plan } from "@/domain/types";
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
  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">Match your plans</h1>
      {values.length === 0 ? (
        <p className="text-sm text-muted-foreground">Your list has no plan column, so members will be added without a plan unless you pick one below.</p>
      ) : (
        <p className="text-sm text-muted-foreground">Tell us which of your plans each value in the file means.</p>
      )}
      <ul className="space-y-3">
        {values.map((v) => (
          <li key={v}>
            <label className="block text-sm font-medium">
              {`Plan for "${v}"`}
              <select className={inputClass} value={Object.hasOwn(planMap, v) ? planMap[v] : ""} onChange={(e) => onChange(v, e.target.value)}>
                <option value="">Not matched</option>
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
        Plan for rows with no plan value (optional)
        <select className={inputClass} value={defaultPlanId ?? ""} onChange={(e) => onDefault(e.target.value || null)}>
          <option value="">No plan</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className={primaryBtn} onClick={onNext}>
        Continue
      </button>
      <button type="button" className={secondaryBtn} onClick={onBack}>
        Back
      </button>
    </section>
  );
}
