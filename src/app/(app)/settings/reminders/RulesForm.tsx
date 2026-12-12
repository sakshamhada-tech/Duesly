"use client";

import { useActionState } from "react";
import type { ReminderSettings } from "@/domain/types";
import { saveReminderRules, type SettingsState } from "../actions";
import { SaveStatus } from "../SaveStatus";

const input = "mt-1 block min-h-11 w-full rounded-lg border bg-background px-3 text-base";
const hint = "mt-1 block text-xs font-normal text-muted-foreground";

export function RulesForm({ r }: { r: ReminderSettings }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveReminderRules, { error: null });
  return (
    <form action={action} className="space-y-5">
      <label className="block text-sm font-medium">
        Remind this many days before
        <input name="remindDaysBefore" required inputMode="numeric" defaultValue={r.remindDaysBefore} className={input} />
        <span className={hint}>0 to 30. Members show up in Remind today this many days before their plan ends.</span>
      </label>
      <label className="block text-sm font-medium">
        Remind after expiry on days
        <input name="overdueReminderDays" defaultValue={r.overdueReminderDays.join(", ")} placeholder="0, 3, 7" className={input} />
        <span className={hint}>Numbers from 0 to 60, separated by commas. 0 is the day it ends.</span>
      </label>
      <label className="block text-sm font-medium">
        Treat as lapsed after (days)
        <input name="lapseAfterDays" required inputMode="numeric" defaultValue={r.lapseAfterDays} className={input} />
        <span className={hint}>1 to 90. After this many days overdue, a member is Lapsed and stops appearing in Remind today.</span>
      </label>
      <label className="block text-sm font-medium">
        Low classes reminder at
        <input name="lowClassesThreshold" required inputMode="numeric" defaultValue={r.lowClassesThreshold} className={input} />
        <span className={hint}>0 to 20 classes left, for class packs.</span>
      </label>
      <SaveStatus state={state} />
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {pending ? "Saving…" : "Save rules"}
      </button>
    </form>
  );
}
