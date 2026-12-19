"use client";

import { AccountField } from "@/components/account/AccountContext";
import { useActionState } from "react";
import type { ReminderSettings } from "@/domain/types";
import { saveReminderRules, type SettingsState } from "../actions";
import { SaveStatus } from "../SaveStatus";
import { inputClass } from "@/lib/ui";
import { useT } from "@/i18n/client";

const input = inputClass;
const hint = "mt-1 block text-xs font-normal text-muted-foreground";

export function RulesForm({ r }: { r: ReminderSettings }) {
  const t = useT();
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveReminderRules, { error: null });
  return (
    <form action={action} className="space-y-5">
      <AccountField />
      <label className="block text-sm font-medium">
        {t("settings.reminders.before")}
        <input name="remindDaysBefore" required inputMode="numeric" defaultValue={r.remindDaysBefore} className={input} />
        <span className={hint}>{t("settings.reminders.beforeHint")}</span>
      </label>
      <label className="block text-sm font-medium">
        {t("settings.reminders.overdue")}
        <input name="overdueReminderDays" defaultValue={r.overdueReminderDays.join(", ")} placeholder="0, 3, 7" className={input} />
        <span className={hint}>{t("settings.reminders.overdueHint")}</span>
      </label>
      <label className="block text-sm font-medium">
        {t("settings.reminders.lapse")}
        <input name="lapseAfterDays" required inputMode="numeric" defaultValue={r.lapseAfterDays} className={input} />
        <span className={hint}>{t("settings.reminders.lapseHint")}</span>
      </label>
      <label className="block text-sm font-medium">
        {t("settings.reminders.low")}
        <input name="lowClassesThreshold" required inputMode="numeric" defaultValue={r.lowClassesThreshold} className={input} />
        <span className={hint}>{t("settings.reminders.lowHint")}</span>
      </label>
      <SaveStatus state={state} />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {pending ? t("settings.saving") : t("settings.reminders.save")}
      </button>
    </form>
  );
}
