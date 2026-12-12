"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { Plan, PlanKind } from "@/domain/types";
import { savePlan, type FormState } from "./actions";

const input = "mt-1 block min-h-11 w-full rounded-lg border bg-background px-3 text-base";

export function PlanForm({ plan }: { plan?: Plan }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePlan, { error: null });
  const [kind, setKind] = useState<PlanKind>(plan?.kind ?? "time");

  return (
    <form action={action} className="space-y-5">
      {plan && <input type="hidden" name="id" value={plan.id} />}
      <label className="block text-sm font-medium">
        Plan name
        <input name="name" required maxLength={60} defaultValue={state.values?.name ?? plan?.name} className={input} />
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Type</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["time", "Time-based"],
              ["class_pack", "Class pack"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-2 rounded-lg border px-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-medium">
        Price (₹)
        <input name="price" required inputMode="decimal" defaultValue={state.values?.price ?? (plan ? String(plan.pricePaise / 100) : "")} className={input} />
      </label>
      {kind === "class_pack" ? (
        <>
          <label className="block text-sm font-medium">
            Number of classes
            <input name="classCount" required inputMode="numeric" defaultValue={state.values?.classCount ?? plan?.classCount ?? ""} className={input} />
          </label>
          <label className="block text-sm font-medium">
            Valid for (days)
            <input name="durationValue" required inputMode="numeric" defaultValue={state.values?.durationValue ?? (plan?.kind === "class_pack" ? plan.durationValue : "")} className={input} />
          </label>
          <input type="hidden" name="durationUnit" value="day" />
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            Duration
            <input name="durationValue" required inputMode="numeric" defaultValue={state.values?.durationValue ?? (plan?.kind === "time" ? plan.durationValue : "")} className={input} />
          </label>
          <label className="block text-sm font-medium">
            Unit
            <select name="durationUnit" defaultValue={plan?.kind === "time" ? plan.durationUnit : "month"} className={input}>
              <option value="day">Days</option>
              <option value="week">Weeks</option>
              <option value="month">Months</option>
              <option value="year">Years</option>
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
          {pending ? "Saving…" : "Save plan"}
        </button>
        <Link href="/settings/plans" className="flex min-h-11 items-center justify-center text-sm text-muted-foreground">
          Cancel
        </Link>
      </div>
    </form>
  );
}
