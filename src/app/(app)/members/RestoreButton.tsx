"use client";

import { useActionState } from "react";
import { restoreMember } from "./actions";

export function RestoreButton({ memberId }: { memberId: string }) {
  const [state, action, pending] = useActionState(restoreMember, { error: null });
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={memberId} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60">
        {pending ? "Restoring…" : "Restore"}
      </button>
    </form>
  );
}
