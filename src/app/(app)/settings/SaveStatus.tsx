"use client";

import { useT } from "@/i18n/client";
import type { SettingsState } from "./actions";

export function SaveStatus({ state }: { state: SettingsState }) {
  const t = useT();
  if (state.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {state.error}
      </p>
    );
  if (state.saved) return <p role="status" className="text-sm text-status-active-fg">{t("settings.saved")}</p>;
  return null;
}
