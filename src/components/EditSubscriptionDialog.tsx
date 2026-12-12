"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseClassesUsed } from "@/domain/renewal";
import { cancelSubscription, editSubscription } from "@/app/(app)/members/[id]/pay/actions";
import { inputClass } from "@/lib/ui";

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
      setError("We could not reach the server. Please try again.");
    }
    setBusy(false);
  }

  const parsedUsed = subscription.kind === "class_pack" ? parseClassesUsed(classesUsed) : ({ ok: true, value: null } as const);

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
        Edit period
      </button>
      <dialog ref={ref} aria-label="Edit membership period" className="m-auto w-[min(92vw,26rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
        <div className="space-y-4">
          <h4 className="font-semibold">Edit membership period</h4>
          <label className="block text-sm font-medium">
            Plan
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} className={input}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Start date
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={input} />
          </label>
          <label className="block text-sm font-medium">
            End date
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={input} />
          </label>
          {subscription.kind === "class_pack" && (
            <label className="block text-sm font-medium">
              Classes used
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
                  setError("Classes used must be a whole number, like 3");
                  return;
                }
                void run(() => editSubscription({ subscriptionId: subscription.id, planId, startDate, endDate, classesUsed: parsedUsed.value }));
              }}
              className="min-h-11 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              Save changes
            </button>
            <button type="button" onClick={() => ref.current?.close()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
              Close
            </button>
          </div>
          <div className="border-t pt-3">
            {confirmCancel ? (
              <div className="space-y-2">
                <p className="text-sm">Cancel this membership period? It will stop counting towards the member&apos;s status. Payments stay in the history.</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => cancelSubscription({ subscriptionId: subscription.id }))}
                    className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-60"
                  >
                    Yes, cancel period
                  </button>
                  <button type="button" onClick={() => setConfirmCancel(false)} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
                    Keep it
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmCancel(true)} className="min-h-11 w-full rounded-xl border bg-card shadow-card px-3 text-sm text-destructive">
                Cancel this period
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
