"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { voidPayment } from "@/app/(app)/members/[id]/pay/actions";
import { inputClass } from "@/lib/ui";
import { useT } from "@/i18n/client";

const input = inputClass;

export function VoidPaymentDialog({ paymentId, amountLabel, canCancelPeriod }: { paymentId: string; amountLabel: string; canCancelPeriod: boolean }) {
  const t = useT();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [cancelPeriod, setCancelPeriod] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await voidPayment({ paymentId, reason: reason || null, cancelSubscription: canCancelPeriod && cancelPeriod });
      if (r.ok) {
        ref.current?.close();
        router.refresh();
      } else setError(r.error);
    } catch {
      setError(t("payments.errors.network"));
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
        {t("payments.void.button")}
      </button>
      <dialog ref={ref} aria-label={t("payments.void.dialogLabel")} className="m-auto w-[min(92vw,26rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
        <div className="space-y-4">
          <h4 className="font-semibold">{t("payments.void.title")}</h4>
          <p className="text-sm text-muted-foreground">{t("payments.void.body", { amount: amountLabel })}</p>
          {canCancelPeriod && (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={cancelPeriod} onChange={(e) => setCancelPeriod(e.target.checked)} className="size-5" />
              {t("payments.void.alsoCancel")}
            </label>
          )}
          <label className="block text-sm font-medium">
            {t("payments.void.reason")}
            <input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} autoComplete="off" className={input} />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={submit} disabled={busy} className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-60">
              {t("payments.void.confirm")}
            </button>
            <button type="button" onClick={() => ref.current?.close()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
              {t("payments.void.keep")}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
