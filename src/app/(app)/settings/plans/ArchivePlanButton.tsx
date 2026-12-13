"use client";

import { useActionState } from "react";
import { useT } from "@/i18n/client";
import { archivePlan } from "./actions";

export function ArchivePlanButton({ id, name }: { id: string; name: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(archivePlan, { error: null });
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm" aria-label={t("settings.plans.archiveLabel", { name })}>
        {t("settings.plans.archive")}
      </button>
      {state.error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
