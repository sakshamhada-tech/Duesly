"use client";

import { AccountField } from "@/components/account/AccountContext";
import { useActionState } from "react";
import { saveBusiness, type SettingsState } from "../actions";
import { SaveStatus } from "../SaveStatus";
import { inputClass } from "@/lib/ui";
import { useT } from "@/i18n/client";

const input = inputClass;
const TYPES = ["gym", "library", "yoga", "dance", "other"] as const;

export function BusinessForm({ name, type, upi }: { name: string; type: string; upi: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveBusiness, { error: null });
  return (
    <form action={action} className="space-y-5">
      <AccountField />
      <label className="block text-sm font-medium">
        {t("settings.business.name")}
        <input name="name" required maxLength={100} defaultValue={name} className={input} />
      </label>
      <label className="block text-sm font-medium">
        {t("settings.business.type")}
        <select name="type" defaultValue={type} className={input}>
          {TYPES.map((v) => (
            <option key={v} value={v}>{t(`settings.business.types.${v}`)}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        {t("settings.business.upi")}
        <input name="upi" maxLength={100} defaultValue={upi} placeholder="yourname@bank" autoComplete="off" className={input} />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">{t("settings.business.upiHint")}</span>
      </label>
      <SaveStatus state={state} />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {pending ? t("settings.saving") : t("settings.save")}
      </button>
    </form>
  );
}
