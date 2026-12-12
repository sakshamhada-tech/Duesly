"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Member } from "@/domain/types";
import type { FormState } from "./actions";

const input = "mt-1 block min-h-11 w-full rounded-lg border bg-background px-3 text-base";

export function MemberForm({
  member,
  action,
  submitLabel,
  cancelHref,
}: {
  member?: Member;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  return (
    <form action={formAction} className="space-y-5">
      {member && <input type="hidden" name="id" value={member.id} />}
      <label className="block text-sm font-medium">
        Name
        <input name="name" required maxLength={100} defaultValue={state.values?.name ?? member?.name} autoComplete="off" className={input} />
      </label>
      <label className="block text-sm font-medium">
        Phone
        <input name="phone" required type="tel" inputMode="tel" defaultValue={state.values?.phone ?? member?.phoneE164 ?? ""} autoComplete="off" className={input} />
      </label>
      <label className="block text-sm font-medium">
        Notes (optional)
        <textarea name="notes" maxLength={1000} rows={3} defaultValue={state.values?.notes ?? member?.notes ?? ""} className={`${input} py-2`} />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
          {state.restore && (
            <>
              {" "}
              <Link href={`/members/${state.restore.id}`} className="inline-flex min-h-11 items-center font-medium underline">
                Restore {state.restore.name}
              </Link>
            </>
          )}
        </p>
      )}
      <div className="space-y-2">
        <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link href={cancelHref} className="flex min-h-11 items-center justify-center text-sm text-muted-foreground">
          Cancel
        </Link>
      </div>
    </form>
  );
}
