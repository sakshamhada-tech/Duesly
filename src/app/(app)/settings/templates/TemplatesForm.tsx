"use client";

import { AccountField } from "@/components/account/AccountContext";
import { useActionState, useState } from "react";
import type { MessageTemplates } from "@/domain/types";
import { defaultTemplates, renderTemplate } from "@/domain/templates";
import { useLocale, useT } from "@/i18n/client";
import { saveTemplates, type SettingsState } from "../actions";
import { SaveStatus } from "../SaveStatus";

const FIELDS: (keyof MessageTemplates)[] = ["expiring", "overdue", "lowClasses"];

export function TemplatesForm({ templates, businessName, upi }: { templates: MessageTemplates; businessName: string; upi: string | null }) {
  const t = useT();
  const locale = useLocale();
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveTemplates, { error: null });
  const [values, setValues] = useState<MessageTemplates>(templates);

  const preview = (tpl: string) =>
    renderTemplate(
      tpl,
      { name: t("templates.sampleName"), business: businessName, plan: t("templates.samplePlan"), endDate: "2027-01-15", amountPaise: 150000, upi, classesLeft: 2 },
      locale,
    );

  return (
    <form action={action} className="space-y-6">
      <AccountField />
      {FIELDS.map((key) => (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium">
            {t(`templates.fields.${key}`)}
            <textarea
              name={key}
              rows={4}
              maxLength={1000}
              value={values[key]}
              onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
              className="mt-1 block w-full rounded-xl border border-input bg-card p-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base"
            />
          </label>
          <div className="rounded-lg bg-muted p-3 text-sm">
            <p className="mb-1 text-xs text-muted-foreground">{t("templates.preview")}</p>
            <p data-testid={`preview-${key === "lowClasses" ? "lowClasses" : key}`} className="whitespace-pre-wrap">{preview(values[key])}</p>
          </div>
          <button type="button" data-testid={`reset-${key}`} onClick={() => setValues((v) => ({ ...v, [key]: defaultTemplates(locale)[key] }))} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
            {t("templates.reset")}
          </button>
        </div>
      ))}
      <SaveStatus state={state} />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {pending ? t("settings.saving") : t("templates.save")}
      </button>
    </form>
  );
}
