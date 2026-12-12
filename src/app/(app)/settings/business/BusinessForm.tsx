"use client";

import { useActionState } from "react";
import { saveBusiness, type SettingsState } from "../actions";
import { SaveStatus } from "../SaveStatus";

const input = "mt-1 block min-h-11 w-full rounded-lg border bg-background px-3 text-base";
const TYPES = [["gym", "Gym"], ["library", "Library"], ["yoga", "Yoga studio"], ["dance", "Dance class"], ["other", "Other"]] as const;

export function BusinessForm({ name, type, upi }: { name: string; type: string; upi: string }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveBusiness, { error: null });
  return (
    <form action={action} className="space-y-5">
      <label className="block text-sm font-medium">
        Business name
        <input name="name" required maxLength={100} defaultValue={name} className={input} />
      </label>
      <label className="block text-sm font-medium">
        Business type
        <select name="type" defaultValue={type} className={input}>
          {TYPES.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        UPI ID
        <input name="upi" maxLength={100} defaultValue={upi} placeholder="yourname@bank" autoComplete="off" className={input} />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">Shown in reminder messages so members can pay you. Leave blank to leave it out.</span>
      </label>
      <SaveStatus state={state} />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
