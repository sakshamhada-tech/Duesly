"use client";

import type { StatusResult } from "@/domain/status";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

/** Badge keys; their text is `status.<key>`. */
const LABELS = {
  active: "status.active",
  due_soon: "status.due_soon",
  overdue: "status.overdue",
  lapsed: "status.lapsed",
  no_plan: "status.no_plan",
  renewed: "status.renewed",
} as const;

// Colours come from the theme's status tokens (globals.css), so they adapt to light and dark.
const STYLES: Record<keyof typeof LABELS, { pill: string; dot: string }> = {
  active: { pill: "bg-status-active-bg text-status-active-fg", dot: "bg-status-active-dot" },
  due_soon: { pill: "bg-status-due-soon-bg text-status-due-soon-fg", dot: "bg-status-due-soon-dot" },
  overdue: { pill: "bg-status-overdue-bg text-status-overdue-fg", dot: "bg-status-overdue-dot" },
  lapsed: { pill: "bg-status-lapsed-bg text-status-lapsed-fg", dot: "bg-status-lapsed-dot" },
  no_plan: { pill: "bg-status-lapsed-bg text-status-lapsed-fg", dot: "bg-status-lapsed-dot" },
  renewed: { pill: "bg-status-renewed-bg text-status-renewed-fg", dot: "bg-status-renewed-dot" },
};

export function badgeKey(s: StatusResult): keyof typeof LABELS {
  return s.upcoming ? "renewed" : s.status;
}

export function StatusBadge({ status, className }: { status: StatusResult; className?: string }) {
  const t = useT();
  const key = badgeKey(status);
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", STYLES[key].pill, className)}>
      <span aria-hidden className={cn("size-1.5 rounded-full", STYLES[key].dot)} />
      {t(LABELS[key])}
    </span>
  );
}
