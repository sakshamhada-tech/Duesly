"use client";

import { useActionState, useState } from "react";
import { setDemoPhone, type DemoPhoneState } from "@/app/(app)/remind/demoPhoneActions";
import { formatPhone } from "@/lib/memberDisplay";
import { inputClass } from "@/lib/ui";
import { useT } from "@/i18n/client";

/** Demo only: lets the visitor send the demo's reminders to their own WhatsApp. */
export function DemoPhoneCard({ phone }: { phone: string | null }) {
  const t = useT();
  const [state, action, pending] = useActionState<DemoPhoneState, FormData>(setDemoPhone, null);
  const [editing, setEditing] = useState(phone === null);
  const showForm = editing || phone === null || (state !== null && "error" in state);

  return (
    <div className="rounded-2xl border-2 border-saffron/70 bg-card p-4 shadow-card">
      <h2 className="font-semibold">{t("demoSend.title")}</h2>
      {!showForm && phone ? (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm">
            {t("demoSend.saved", { phone: formatPhone(phone) })}
          </p>
          <button type="button" onClick={() => setEditing(true)} className="min-h-11 rounded-xl border bg-card px-3 text-sm font-medium">
            {t("demoSend.change")}
          </button>
        </div>
      ) : (
        <form action={action} onSubmit={() => setEditing(false)} className="mt-1 space-y-2">
          <p className="text-sm text-muted-foreground">{t("demoSend.lead")}</p>
          <label className="block text-sm font-medium">
            {t("demoSend.label")}
            <input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} defaultValue={phone ? formatPhone(phone) : ""} required className={inputClass} />
          </label>
          {state !== null && "error" in state && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {pending ? t("demoSend.saving") : t("demoSend.save")}
          </button>
        </form>
      )}
    </div>
  );
}
