"use client";

import { useActionState, useRef, useState } from "react";
import { deleteAccount, type SettingsState } from "./actions";

export function DeleteAccountDialog({ businessName }: { businessName: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState<SettingsState, FormData>(deleteAccount, { error: null });
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="lift flex min-h-12 w-full items-center rounded-2xl bg-card px-4 font-medium text-destructive shadow-card">
        Delete account
      </button>
      <dialog ref={ref} aria-label="Delete account" className="m-auto w-[min(92vw,26rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
        <form action={action} className="space-y-4">
          <h3 className="font-semibold">Delete your account?</h3>
          <p className="text-sm text-muted-foreground">
            This permanently deletes {businessName} with all its members, payments and history. It cannot be undone. Export your data first if you want a copy.
          </p>
          <label className="block text-sm font-medium">
            Type your business name to confirm
            <input name="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base" />
          </label>
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="submit" disabled={pending || typed.trim() !== businessName.trim()} className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-50">
              Delete everything
            </button>
            <button type="button" onClick={() => ref.current?.close()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
              Keep my account
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
