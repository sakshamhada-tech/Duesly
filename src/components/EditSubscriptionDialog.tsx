"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseClassesUsed } from "@/domain/renewal";
import { cancelSubscription, editSubscription } from "@/app/(app)/members/[id]/pay/actions";
import { inputClass } from "@/lib/ui";
import { useT } from "@/i18n/client";

const input = inputClass;

export type EditableSubscription = {
  id: string;
  planId: string;
  kind: "time" | "class_pack";
  classesUsed: number;
  startDate: string;
  endDate: string;
};

export function EditSubscriptionDialog({ subscription, plans }: { subscription: EditableSubscription; plans: { id: string; name: string }[] }) {
  const t = useT();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [planId, setPlanId] = useState(subscription.planId);
  const [startDate, setStartDate] = useState(subscription.startDate);
  const [endDate, setEndDate] = useState(subscription.endDate);
  const [classesUsed, setClassesUsed] = useState(String(subscription.classesUsed));
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => ReturnType<typeof editSubscription>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fn();
      if (r.ok) {
        ref.current?.close();
        router.refresh();
      } else setError(r.error);
    } catch {
      setError(t("payments.errors.network"));
    }
    setBusy(false);
  }

  const parsedUsed = subscription.kind === "class_pack" ? parseClassesUsed(classesUsed) : ({ ok: true, value: null } as const);

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
        {t("payments.editPeriod.button")}
      </button>
      <dialog ref={ref} aria-label={t("payments.editPeriod.title")} className="m-auto w-[min(92vw,26rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
        <div className="space-y-4">
          <h4 className="font-semibold">{t("payments.editPeriod.title")}</h4>
          <label className="block text-sm font-medium">
            {t("payments.editPeriod.plan")}
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} className={input}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {t("payments.editPeriod.startDate")}
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={input} />
          </label>
          <label className="block text-sm font-medium">
            {t("payments.editPeriod.endDate")}
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={input} />
          </label>
          {subscription.kind === "class_pack" && (
            <label className="block text-sm font-medium">
              {t("payments.editPeriod.classesUsed")}
              <input inputMode="numeric" value={classesUsed} onChange={(e) => setClassesUsed(e.target.value)} className={input} />
            </label>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (!parsedUsed.ok) {
                  setError(t("payments.editPeriod.classesUsedHint"));
                  return;
                }
                void run(() => editSubscription({ subscriptionId: subscription.id, planId, startDate, endDate, classesUsed: parsedUsed.value }));
              }}
              className="min-h-11 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              {t("payments.editPeriod.save")}
            </button>
            <button type="button" onClick={() => ref.current?.close()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
              {t("payments.editPeriod.close")}
            </button>
          </div>
          <div className="border-t pt-3">
            {confirmCancel ? (
              <div className="space-y-2">
                <p className="text-sm">{t("payments.editPeriod.cancelConfirm")}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => cancelSubscription({ subscriptionId: subscription.id }))}
                    className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-60"
                  >
                    {t("payments.editPeriod.cancelYes")}
                  </button>
                  <button type="button" onClick={() => setConfirmCancel(false)} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
                    {t("payments.editPeriod.keep")}
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmCancel(true)} className="min-h-11 w-full rounded-xl border bg-card shadow-card px-3 text-sm text-destructive">
                {t("payments.editPeriod.cancelPeriod")}
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
