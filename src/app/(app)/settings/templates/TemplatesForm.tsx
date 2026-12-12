"use client";

import { useActionState, useState } from "react";
import type { MessageTemplates } from "@/domain/types";
import { DEFAULT_TEMPLATES, renderTemplate } from "@/domain/templates";
import { saveTemplates, type SettingsState } from "../actions";
import { SaveStatus } from "../SaveStatus";

const FIELDS: { key: keyof MessageTemplates; label: string }[] = [
  { key: "expiring", label: "Ending soon message" },
  { key: "overdue", label: "Overdue message" },
  { key: "lowClasses", label: "Low classes message" },
];

export function TemplatesForm({ templates, businessName, upi }: { templates: MessageTemplates; businessName: string; upi: string | null }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveTemplates, { error: null });
  const [values, setValues] = useState<MessageTemplates>(templates);

  const preview = (tpl: string) =>
    renderTemplate(tpl, { name: "Priya", business: businessName, plan: "Monthly", endDate: "2027-01-15", amountPaise: 150000, upi, classesLeft: 2 });

  return (
    <form action={action} className="space-y-6">
      {FIELDS.map(({ key, label }) => (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium">
            {label}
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
            <p className="mb-1 text-xs text-muted-foreground">Preview with a sample member</p>
            <p data-testid={`preview-${key === "lowClasses" ? "lowClasses" : key}`} className="whitespace-pre-wrap">{preview(values[key])}</p>
          </div>
          <button type="button" data-testid={`reset-${key}`} onClick={() => setValues((v) => ({ ...v, [key]: DEFAULT_TEMPLATES[key] }))} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
            Reset to default
          </button>
        </div>
      ))}
      <SaveStatus state={state} />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {pending ? "Saving…" : "Save templates"}
      </button>
    </form>
  );
}
