"use client";

import { AccountField } from "@/components/account/AccountContext";
import { useActionState, useState } from "react";
import Link from "next/link";
import type { Plan, PlanKind } from "@/domain/types";
import { savePlan, type FormState } from "./actions";
import { inputClass } from "@/lib/ui";
import { useT } from "@/i18n/client";

const input = inputClass;

export function PlanForm({ plan }: { plan?: Plan }) {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(savePlan, { error: null });
  const [kind, setKind] = useState<PlanKind>(plan?.kind ?? "time");

  return (
    <form action={action} className="space-y-5">
      <AccountField />
      {plan && <input type="hidden" name="id" value={plan.id} />}
      <label className="block text-sm font-medium">
        {t("settings.plans.form.name")}
        <input name="name" required maxLength={60} defaultValue={state.values?.name ?? plan?.name} className={input} />
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("settings.plans.form.type")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["time", t("settings.plans.form.time")],
              ["class_pack", t("settings.plans.form.classPack")],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 has-[:checked]:border-accent-text has-[:checked]:bg-accent">
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-medium">
        {t("settings.plans.form.price")}
        <input name="price" required inputMode="decimal" defaultValue={state.values?.price ?? (plan ? String(plan.pricePaise / 100) : "")} className={input} />
      </label>
      {kind === "class_pack" ? (
        <>
          <label className="block text-sm font-medium">
            {t("settings.plans.form.classCount")}
            <input name="classCount" required inputMode="numeric" defaultValue={state.values?.classCount ?? plan?.classCount ?? ""} className={input} />
          </label>
          <label className="block text-sm font-medium">
            {t("settings.plans.form.validDays")}
            <input name="durationValue" required inputMode="numeric" defaultValue={state.values?.durationValue ?? (plan?.kind === "class_pack" ? plan.durationValue : "")} className={input} />
          </label>
          <input type="hidden" name="durationUnit" value="day" />
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            {t("settings.plans.form.duration")}
            <input name="durationValue" required inputMode="numeric" defaultValue={state.values?.durationValue ?? (plan?.kind === "time" ? plan.durationValue : "")} className={input} />
          </label>
          <label className="block text-sm font-medium">
            {t("settings.plans.form.unit")}
            <select name="durationUnit" defaultValue={plan?.kind === "time" ? plan.durationUnit : "month"} className={input}>
              {(["day", "week", "month", "year"] as const).map((u) => (
                <option key={u} value={u}>
                  {t(`settings.plans.form.units.${u}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="space-y-2">
        <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
          {pending ? t("settings.saving") : t("settings.plans.form.save")}
        </button>
        <Link href="/settings/plans" className="flex min-h-11 items-center justify-center text-sm text-muted-foreground">
          {t("settings.plans.form.cancel")}
        </Link>
      </div>
    </form>
  );
}
