"use client";

import { useActionState, useState } from "react";
import { archiveMember } from "./actions";

export function ArchiveButton({ memberId, name }: { memberId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(archiveMember, { error: null });
  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="min-h-11 w-full rounded-xl border bg-card shadow-card px-4 text-sm font-medium">
        Archive member
      </button>
    );
  }
  return (
    <form action={action} className="space-y-2 rounded-2xl bg-card p-3 shadow-card">
      <input type="hidden" name="id" value={memberId} />
      <p className="text-sm">Archive {name}? They will be hidden from your lists. Their payment history is kept.</p>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground">
          Yes, archive
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
          Keep member
        </button>
      </div>
    </form>
  );
}
