"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { presetFor } from "@/domain/businessTemplates";
import { formatINR, parseRupeesToPaise } from "@/domain/money";
import type { BusinessType } from "@/domain/types";
import { useLocale, useT } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { completeOnboarding } from "./actions";

const TYPES: BusinessType[] = ["gym", "library", "yoga", "dance", "other"];

type PlanDraft = ReturnType<typeof presetFor>["plans"][number] & { price: string };

function draftsFor(type: BusinessType, locale: Locale): PlanDraft[] {
  return presetFor(type, locale).plans.map((p) => ({ ...p, price: String(p.pricePaise / 100) }));
}

const inputClass = "mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base";
const primaryBtn =
  "min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60";
const secondaryBtn = "min-h-12 w-full rounded-xl border bg-card shadow-card px-4 text-base font-medium";

export function OnboardingForm() {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [type, setType] = useState<BusinessType>("gym");
  const [plans, setPlans] = useState<PlanDraft[]>(() => draftsFor("gym", locale));
  const [upi, setUpi] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Switching language mid-setup renames the suggested plans; prices already typed are kept.
  const [plansLocale, setPlansLocale] = useState(locale);
  if (plansLocale !== locale) {
    setPlansLocale(locale);
    const renamed = draftsFor(type, locale);
    setPlans((prev) => prev.map((p, i) => ({ ...p, name: renamed[i]?.name ?? p.name })));
  }

  function pickType(next: BusinessType) {
    setType(next);
    setPlans(draftsFor(next, locale));
  }

  function next() {
    setError(null);
    if (step === 1 && !name.trim()) return setError(t("onboarding.errors.name"));
    if (step === 2) {
      if (plans.some((p) => parseRupeesToPaise(p.price) === null)) {
        return setError(t("onboarding.errors.price"));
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
      <p className="text-sm text-muted-foreground">{t("onboarding.step", { step: Math.min(step, 4) })}</p>

      {step === 1 && (
        <section className="space-y-5">
          <h1 className="text-2xl font-semibold tracking-tight">{t("onboarding.about.title")}</h1>
          <label className="block text-sm font-medium">
            {t("onboarding.about.name")}
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="organization"
              maxLength={100}
            />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{t("onboarding.about.kind")}</legend>
            <div className="grid grid-cols-2 gap-2">
              {TYPES.map((value) => (
                <label
                  key={value}
                  className="flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 has-[:checked]:border-accent-text has-[:checked]:bg-accent"
                >
                  <input
                    type="radio"
                    name="type"
                    value={value}
                    checked={type === value}
                    onChange={() => pickType(value)}
                  />
                  {t(`onboarding.types.${value}`)}
                </label>
              ))}
            </div>
          </fieldset>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-5">
          <h1 className="text-2xl font-semibold tracking-tight">{t("onboarding.plans.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("onboarding.plans.intro")}
          </p>
          <ul className="space-y-3">
            {plans.map((p, i) => (
              <li key={p.name} className="rounded-2xl bg-card p-3 shadow-card">
                <label className="block text-sm font-medium" htmlFor={`price-${i}`}>
                  {t("onboarding.plans.price", { plan: p.name })}
                </label>
                <p className="text-xs text-muted-foreground">
                  {p.kind === "class_pack"
                    ? t("plan.classPack", { classes: p.classCount ?? 0, duration: t("plan.unit.day", { count: p.durationValue }) })
                    : t(`plan.unit.${p.durationUnit}`, { count: p.durationValue })}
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
          <h1 className="text-2xl font-semibold tracking-tight">{t("onboarding.pay.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("onboarding.pay.intro")}
          </p>
          <label className="block text-sm font-medium">
            {t("onboarding.pay.upi")}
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
          <h1 className="text-2xl font-semibold tracking-tight">{t("onboarding.members.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("onboarding.members.intro")}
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
            {t("onboarding.members.import")}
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
            {t("onboarding.continue")}
          </button>
        ) : (
          <button type="button" className={secondaryBtn} onClick={() => submit("/home")} disabled={pending}>
            {pending ? t("onboarding.settingUp") : t("onboarding.skipForNow")}
          </button>
        )}
        {step === 3 && (
          <button type="button" className={secondaryBtn} onClick={() => (setUpi(""), next())}>
            {t("onboarding.skip")}
          </button>
        )}
        {step > 1 && (
          <button
            type="button"
            className="min-h-11 w-full text-sm text-muted-foreground"
            onClick={() => (setError(null), setStep(step - 1))}
          >
            {t("onboarding.back")}
          </button>
        )}
      </div>
    </div>
  );
}
