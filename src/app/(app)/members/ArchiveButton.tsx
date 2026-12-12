"use client";

import { useState } from "react";
import { archiveMember } from "./actions";

export function ArchiveButton({ memberId, name }: { memberId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="min-h-11 w-full rounded-xl border px-4 text-sm font-medium">
        Archive member
      </button>
    );
  }
  return (
    <form action={archiveMember} className="space-y-2 rounded-xl border p-3">
      <input type="hidden" name="id" value={memberId} />
      <p className="text-sm">Archive {name}? They will be hidden from your lists. Their payment history is kept.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" className="min-h-11 rounded-lg bg-destructive px-3 text-sm font-medium text-white">
          Yes, archive
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-lg border px-3 text-sm">
          Keep member
        </button>
      </div>
    </form>
  );
}
