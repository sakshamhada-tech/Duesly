"use client";

import { useActionState, useRef, useState } from "react";
import { useT } from "@/i18n/client";
import { deleteAccount, type SettingsState } from "./actions";
import { HoldButton } from "@/components/HoldButton";
import { AccountField } from "@/components/account/AccountContext";

export function DeleteAccountDialog({ businessName }: { businessName: string }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState<SettingsState, FormData>(deleteAccount, { error: null });
  return (
    <>
      <dialog ref={ref} aria-label={t("settings.deleteAccount.button")} className="m-auto w-[min(92vw,26rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
        <form action={action} className="space-y-4">
          <AccountField />
          <h3 className="font-semibold">{t("settings.deleteAccount.title")}</h3>
          <p className="text-sm text-muted-foreground">
            {t("settings.deleteAccount.body", { business: businessName })}
          </p>
          <label className="block text-sm font-medium">
            {t("settings.deleteAccount.confirm")}
            <input name="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base" />
          </label>
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="submit" disabled={pending || typed.trim() !== businessName.trim()} className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-50">
              {t("settings.deleteAccount.submit")}
            </button>
            <button type="button" onClick={() => ref.current?.close()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
              {t("settings.deleteAccount.keep")}
            </button>
          </div>
        </form>
      </dialog>
      <HoldButton
        label={t("settings.deleteAccount.button")}
        hint={t("settings.deleteAccount.hold")}
        holdingHint={t("settings.deleteAccount.holding")}
        onComplete={() => ref.current?.showModal()}
      />
    </>
  );
}
