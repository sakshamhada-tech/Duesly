"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { markAttended, type MarkResult } from "@/app/(app)/attendance/actions";
import { cn } from "@/lib/utils";

type Blocked = Extract<MarkResult, { reason: "no_active_subscription" | "pack_exhausted" | "expired" | "before_pack_start" }>["reason"];

export function BlockedSheet({ reason, memberId, onClose }: { reason: Blocked | null; memberId: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (reason && !d.open) d.showModal();
    if (!reason && d.open) d.close();
  }, [reason]);
  const copy =
    reason === "before_pack_start"
      ? { text: "This date is before the renewed pack starts. Mark it from today, or edit the pack's start date.", link: "Open member", q: "", href: `/members/${memberId}` }
      : reason === "pack_exhausted"
      ? { text: "Pack used up", link: "Renew now", q: " — Renew now?", href: `/members/${memberId}/pay` }
      : reason === "expired"
        ? { text: "Membership ended", link: "Renew now", q: " — Renew now?", href: `/members/${memberId}/pay` }
        : { text: "No active membership", link: "Record a payment", q: " — Record a payment first", href: `/members/${memberId}/pay` };
  return (
    <dialog ref={ref} aria-label="Cannot mark attendance" onClose={onClose} className="m-auto w-[min(92vw,24rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
      <div className="space-y-4">
        <p className="font-semibold">
          {copy.text}
          {copy.q}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Link href={copy.href} className="flex min-h-11 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">
            {copy.link}
          </Link>
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Member-page button. Prominent for class packs; secondary for time plans. */
export function MarkAttendedButton({ memberId, prominent }: { memberId: string; prominent: boolean }) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<Blocked | null>(null);

  async function onClick() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const r = await markAttended({ memberId }) // the server uses today's IST date at this moment;
      if (r.ok) {
        const left = r.classesLeft === null ? "" : ` ${Math.max(r.classesLeft, 0)} ${r.classesLeft === 1 ? "class" : "classes"} left.`;
        setMessage(`${r.alreadyMarked ? "Already marked today." : "Marked attended."}${left}`);
        router.refresh();
      } else if (r.reason === "error") setMessage(r.error);
      else setBlocked(r.reason);
    } catch {
      setMessage("We could not reach the server. Please try again.");
    }
    inFlight.current = false;
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className={cn(
          "flex min-h-12 items-center justify-center rounded-xl px-3 text-sm font-medium disabled:opacity-60",
          prominent ? "col-span-2 bg-primary text-primary-foreground" : "border",
        )}
      >
        Mark attended
      </button>
      {message && (
        <p role="status" className="col-span-2 text-sm text-muted-foreground">
          {message}
        </p>
      )}
      <BlockedSheet reason={blocked} memberId={memberId} onClose={() => setBlocked(null)} />
    </>
  );
}
