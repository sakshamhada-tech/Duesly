"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { markAttended, undoAttendance } from "@/app/(app)/attendance/actions";
import { StatusBadge } from "@/components/StatusBadge";
import { BlockedSheet } from "@/components/MarkAttendedButton";
import { endsText, formatPhone, planName } from "@/lib/memberDisplay";
import { useLocale, useT } from "@/i18n/client";
import type { ChecklistRow } from "@/data/attendance";

type Blocked = "no_active_subscription" | "pack_exhausted" | "expired" | "before_pack_start";

export function AttendanceChecklist({ rows, date }: { rows: ChecklistRow[]; date: string }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const inFlight = useRef(new Set<string>());
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<{ reason: Blocked; memberId: string } | null>(null);

  async function toggle(row: ChecklistRow) {
    if (inFlight.current.has(row.memberId)) return;
    inFlight.current.add(row.memberId);
    setBusyIds((b) => [...b, row.memberId]);
    setError(null);
    try {
      if (row.attendanceId) {
        const r = await undoAttendance({ attendanceId: row.attendanceId });
        if (!r.ok) setError(r.error);
      } else {
        const r = await markAttended({ memberId: row.memberId, attendedOn: date });
        if (!r.ok) {
          if (r.reason === "error") setError(r.error);
          else setBlocked({ reason: r.reason, memberId: row.memberId });
        }
      }
      router.refresh();
    } catch {
      setError("We could not reach the server. Please try again.");
    }
    inFlight.current.delete(row.memberId);
    setBusyIds((b) => b.filter((id) => id !== row.memberId));
  }

  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No members to mark for this search.</p>;

  return (
    <>
      {error && (
        <p role="alert" className="mb-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="space-y-2">
        {rows.map((row) => {
          const marked = row.attendanceId !== null;
          const sub = [planName(row.status), endsText(row.status, t, locale)].filter((p) => p && p !== "—").join(" · ");
          return (
            <li key={row.memberId} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-card px-3 py-2 shadow-card">
              <span className="min-w-0">
                <span className="block truncate font-medium">{row.name}</span>
                <span className="block truncate text-sm text-muted-foreground">{sub || formatPhone(row.phone)}</span>
                <StatusBadge status={row.status} className="mt-1" />
              </span>
              <button
                type="button"
                onClick={() => toggle(row)}
                disabled={busyIds.includes(row.memberId)}
                aria-pressed={marked}
                className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium disabled:opacity-60 ${marked ? "bg-status-active-bg text-status-active-fg" : "bg-primary text-primary-foreground"}`}
              >
                {marked ? "✓ Marked" : "Mark attended"}
              </button>
            </li>
          );
        })}
      </ul>
      <BlockedSheet reason={blocked?.reason ?? null} memberId={blocked?.memberId ?? ""} onClose={() => setBlocked(null)} />
    </>
  );
}
