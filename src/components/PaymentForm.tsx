"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { overlapsCurrentPeriod } from "@/domain/renewal";
import { planEndDate, formatDateIN } from "@/domain/dates";
import { parseRupeesToPaise } from "@/domain/money";
import type { DurationUnit, PaymentMethod } from "@/domain/types";
import { recordPaymentOnly, renewMembership } from "@/app/(app)/members/[id]/pay/actions";
import { inputClass } from "@/lib/ui";
import { useT, useLocale } from "@/i18n/client";

export type PlanOption = { id: string; name: string; pricePaise: number; durationValue: number; durationUnit: DurationUnit; label: string };
export type SubscriptionOption = { id: string; label: string };

const input = inputClass;

function rupees(paise: number): string {
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

export function PaymentForm({
  memberId,
  plans,
  subscriptions,
  defaultPlanId,
  defaultStart,
  defaultSubscriptionId,
  currentEnd,
  today,
}: {
  memberId: string;
  plans: PlanOption[];
  subscriptions: SubscriptionOption[];
  defaultPlanId: string;
  defaultStart: string;
  defaultSubscriptionId: string | null;
  /** End date of the furthest-ahead running period, or null when nothing is running. */
  currentEnd: string | null;
  today: string;
}) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [clientRequestId] = useState(() => crypto.randomUUID());
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialPlan = plans.find((p) => p.id === defaultPlanId) ?? plans[0];
  const [paymentOnly, setPaymentOnly] = useState(false);
  const [planId, setPlanId] = useState(initialPlan.id);
  const [subscriptionId, setSubscriptionId] = useState(defaultSubscriptionId ?? subscriptions[0]?.id ?? "");
  const [startDate, setStartDate] = useState(defaultStart);
  const [amount, setAmount] = useState(rupees(initialPlan.pricePaise));
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [paidOn, setPaidOn] = useState(today);
  // Untouched means "today" at the moment of saving, so an app left open overnight never uses yesterday.
  const [paidOnEdited, setPaidOnEdited] = useState(false);
  const [note, setNote] = useState("");

  const plan = plans.find((p) => p.id === planId) ?? initialPlan;
  const endPreview = /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? planEndDate(startDate, plan.durationValue, plan.durationUnit) : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current) return;
    const paise = parseRupeesToPaise(amount);
    if (paise === null || paise <= 0) {
      setError(t("payments.form.amountHint"));
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      const common = { amountPaise: paise, method, paidOn: paidOnEdited ? paidOn : undefined, note: note || null, clientRequestId };
      const result = paymentOnly
        ? await recordPaymentOnly({ subscriptionId, ...common })
        : await renewMembership({ memberId, planId, startDate, ...common });
      if (result.ok) {
        router.push(`/members/${memberId}`);
        return; // stay locked until the page changes
      }
      setError(result.error);
    } catch {
      setError(t("payments.errors.networkLong"));
    }
    submitting.current = false;
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {subscriptions.length > 0 && (
        <label className="flex min-h-11 items-center gap-3 rounded-xl border bg-card shadow-card px-3 text-sm font-medium">
          <input type="checkbox" checked={paymentOnly} onChange={(e) => setPaymentOnly(e.target.checked)} className="size-5" />
          {t("payments.form.paymentOnly")}
        </label>
      )}

      {paymentOnly ? (
        <label className="block text-sm font-medium">
          {t("payments.form.period")}
          <select value={subscriptionId} onChange={(e) => setSubscriptionId(e.target.value)} className={input}>
            {subscriptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <label className="block text-sm font-medium">
            {t("payments.form.plan")}
            <select
              value={planId}
              onChange={(e) => {
                setPlanId(e.target.value);
                const p = plans.find((x) => x.id === e.target.value);
                if (p) setAmount(rupees(p.pricePaise));
              }}
              className={input}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {t("payments.form.startDate")}
            <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className={input} />
          </label>
          {currentEnd && overlapsCurrentPeriod(startDate, currentEnd) && (
            <p role="alert" className="-mt-3 text-sm text-status-due-soon-fg">
              {t("payments.form.overlaps", { date: formatDateIN(currentEnd, locale) })}
            </p>
          )}
          {endPreview && <p className="-mt-3 text-sm text-muted-foreground">{t("payments.form.ends", { date: formatDateIN(endPreview, locale) })}</p>}
        </>
      )}

      <label className="block text-sm font-medium">
        {t("payments.form.amount")}
        <input inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} autoComplete="off" className={input} />
      </label>
      <label className="block text-sm font-medium">
        {t("payments.form.method")}
        <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className={input}>
          <option value="cash">{t("payments.method.cash")}</option>
          <option value="upi">{t("payments.method.upi")}</option>
          <option value="bank">{t("payments.method.bank")}</option>
          <option value="other">{t("payments.method.other")}</option>
        </select>
      </label>
      <label className="block text-sm font-medium">
        {t("payments.form.paidOn")}
        <input type="date" required value={paidOn} onChange={(e) => {
            setPaidOn(e.target.value);
            setPaidOnEdited(true);
          }} className={input} />
      </label>
      <label className="block text-sm font-medium">
        {t("payments.form.note")}
        <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} autoComplete="off" className={input} />
      </label>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {busy ? t("payments.form.saving") : t("payments.form.save")}
      </button>
    </form>
  );
}
