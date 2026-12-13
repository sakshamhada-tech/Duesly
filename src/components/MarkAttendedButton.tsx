"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { markAttended, type MarkResult } from "@/app/(app)/attendance/actions";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

type Blocked = Extract<MarkResult, { reason: "no_active_subscription" | "pack_exhausted" | "expired" | "before_pack_start" }>["reason"];

export function BlockedSheet({ reason, memberId, onClose }: { reason: Blocked | null; memberId: string; onClose: () => void }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (reason && !d.open) d.showModal();
    if (!reason && d.open) d.close();
  }, [reason]);
  const copy =
    reason === "before_pack_start"
      ? { text: t("attendance.blocked.beforePackStart"), link: t("attendance.blocked.openMember"), href: `/members/${memberId}` }
      : reason === "pack_exhausted"
      ? { text: t("attendance.blocked.packUsedUp"), link: t("attendance.blocked.renewNow"), href: `/members/${memberId}/pay` }
      : reason === "expired"
        ? { text: t("attendance.blocked.expired"), link: t("attendance.blocked.renewNow"), href: `/members/${memberId}/pay` }
        : { text: t("attendance.blocked.noMembership"), link: t("attendance.blocked.recordPayment"), href: `/members/${memberId}/pay` };
  return (
    <dialog ref={ref} aria-label={t("attendance.blocked.dialogLabel")} onClose={onClose} className="m-auto w-[min(92vw,24rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
      <div className="space-y-4">
        <p className="font-semibold">
          {copy.text}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Link href={copy.href} className="flex min-h-11 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">
            {copy.link}
          </Link>
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
            {t("attendance.blocked.close")}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Member-page button. Prominent for class packs; secondary for time plans. */
export function MarkAttendedButton({ memberId, prominent }: { memberId: string; prominent: boolean }) {
  const t = useT();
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
        const done = r.alreadyMarked ? t("attendance.result.alreadyMarked") : t("attendance.result.marked");
        const left = r.classesLeft === null ? "" : ` ${t("attendance.result.classesLeft", { count: Math.max(r.classesLeft, 0) })}`;
        setMessage(`${done}${left}`);
        router.refresh();
      } else if (r.reason === "error") setMessage(r.error);
      else setBlocked(r.reason);
    } catch {
      setMessage(t("errors.network"));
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
        {t("attendance.markAttended")}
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
