"use client";

import { useActionState, useState } from "react";
import { archiveMember } from "./actions";
import { useT } from "@/i18n/client";

export function ArchiveButton({ memberId, name }: { memberId: string; name: string }) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(archiveMember, { error: null });
  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="min-h-11 w-full rounded-xl border bg-card shadow-card px-4 text-sm font-medium">
        {t("members.archive.button")}
      </button>
    );
  }
  return (
    <form action={action} className="space-y-2 rounded-2xl bg-card p-3 shadow-card">
      <input type="hidden" name="id" value={memberId} />
      <p className="text-sm">{t("members.archive.confirm", { name })}</p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground">
          {t("members.archive.yes")}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
          {t("members.archive.keep")}
        </button>
      </div>
    </form>
  );
}
