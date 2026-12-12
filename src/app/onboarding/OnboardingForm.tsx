"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { presetFor } from "@/domain/businessTemplates";
import { formatINR, parseRupeesToPaise } from "@/domain/money";
import type { BusinessType } from "@/domain/types";
import { completeOnboarding } from "./actions";

const TYPES: { value: BusinessType; label: string }[] = [
  { value: "gym", label: "Gym" },
  { value: "library", label: "Library" },
  { value: "yoga", label: "Yoga" },
  { value: "dance", label: "Dance" },
  { value: "other", label: "Other" },
];

type PlanDraft = ReturnType<typeof presetFor>["plans"][number] & { price: string };

function draftsFor(type: BusinessType): PlanDraft[] {
  return presetFor(type).plans.map((p) => ({ ...p, price: String(p.pricePaise / 100) }));
}

const inputClass = "mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base";
const primaryBtn =
  "min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60";
const secondaryBtn = "min-h-12 w-full rounded-xl border bg-card shadow-card px-4 text-base font-medium";

export function OnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [type, setType] = useState<BusinessType>("gym");
  const [plans, setPlans] = useState<PlanDraft[]>(() => draftsFor("gym"));
  const [upi, setUpi] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function pickType(next: BusinessType) {
    setType(next);
    setPlans(draftsFor(next));
  }

  function next() {
    setError(null);
    if (step === 1 && !name.trim()) return setError("Please enter your business name.");
    if (step === 2) {
      if (plans.some((p) => parseRupeesToPaise(p.price) === null)) {
        return setError("Please enter a valid price for every plan, like 1500.");
      }
    }
    setStep(step + 1);
  }

  function submit(destination: string) {
    setError(null);
    startTransition(async () => {
      const result = await completeOnboarding({
        name,
        type,
        upiId: upi,
        plans: plans.map(({ price, ...p }) => ({ ...p, pricePaise: parseRupeesToPaise(price) ?? 0 })),
      });
      if (!result.ok) return setError(result.error);
      router.replace(destination);
      router.refresh();
    });
  }

  return (
    <div className="mt-2 space-y-6">
      <p className="text-sm text-muted-foreground">Step {Math.min(step, 4)} of 4</p>

      {step === 1 && (
        <section className="space-y-5">
          <h1 className="text-2xl font-semibold tracking-tight">Tell us about your business</h1>
          <label className="block text-sm font-medium">
            Business name
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="organization"
              maxLength={100}
            />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">What kind of business is it?</legend>
            <div className="grid grid-cols-2 gap-2">
              {TYPES.map((t) => (
                <label
                  key={t.value}
                  className="flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 has-[:checked]:border-accent-text has-[:checked]:bg-accent"
                >
                  <input
                    type="radio"
                    name="type"
                    value={t.value}
                    checked={type === t.value}
                    onChange={() => pickType(t.value)}
                  />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-5">
          <h1 className="text-2xl font-semibold tracking-tight">Your plans</h1>
          <p className="text-sm text-muted-foreground">
            We added the usual plans for this kind of business. Change the prices to match yours.
          </p>
          <ul className="space-y-3">
            {plans.map((p, i) => (
              <li key={p.name} className="rounded-2xl bg-card p-3 shadow-card">
                <label className="block text-sm font-medium" htmlFor={`price-${i}`}>
                  {p.name} price
                </label>
                <p className="text-xs text-muted-foreground">
                  {p.kind === "class_pack"
                    ? `${p.classCount} classes, valid ${p.durationValue} days`
                    : `${p.durationValue} ${p.durationUnit}${p.durationValue > 1 ? "s" : ""}`}
                  {" · "}
                  {formatINR(parseRupeesToPaise(p.price) ?? 0)}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span aria-hidden>₹</span>
                  <input
                    id={`price-${i}`}
                    className="block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base"
                    inputMode="decimal"
                    value={p.price}
                    onChange={(e) =>
                      setPlans(plans.map((q, j) => (j === i ? { ...q, price: e.target.value } : q)))
                    }
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-5">
          <h1 className="text-2xl font-semibold tracking-tight">How do members pay you?</h1>
          <p className="text-sm text-muted-foreground">
            Your UPI ID goes into reminder messages so members can pay quickly. You can skip this and add it later.
          </p>
          <label className="block text-sm font-medium">
            UPI ID
            <input
              className={inputClass}
              value={upi}
              onChange={(e) => setUpi(e.target.value)}
              placeholder="yourname@bank"
              autoCapitalize="none"
              autoCorrect="off"
            />
          </label>
        </section>
      )}

      {step === 4 && (
        <section className="space-y-5">
          <h1 className="text-2xl font-semibold tracking-tight">Add your members</h1>
          <p className="text-sm text-muted-foreground">
            Bring in your existing members from a spreadsheet, or add them later from the Members tab.
          </p>
          <Link
            href="/settings/import?from=onboarding"
            className="flex min-h-12 w-full items-center justify-center rounded-xl border bg-card shadow-card px-4 text-base font-medium"
            onClick={(e) => {
              // Finish setup first, then continue to import.
              e.preventDefault();
              submit("/settings/import?from=onboarding");
            }}
          >
            Import from a spreadsheet
          </Link>
        </section>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="space-y-2">
        {step < 4 ? (
          <button type="button" className={primaryBtn} onClick={next}>
            Continue
          </button>
        ) : (
          <button type="button" className={secondaryBtn} onClick={() => submit("/home")} disabled={pending}>
            {pending ? "Setting up…" : "Skip for now"}
          </button>
        )}
        {step === 3 && (
          <button type="button" className={secondaryBtn} onClick={() => (setUpi(""), next())}>
            Skip
          </button>
        )}
        {step > 1 && (
          <button
            type="button"
            className="min-h-11 w-full text-sm text-muted-foreground"
            onClick={() => (setError(null), setStep(step - 1))}
          >
            Back
          </button>
        )}
      </div>
    </div>
  );
}
