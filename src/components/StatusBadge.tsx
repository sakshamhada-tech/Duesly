import type { StatusResult } from "@/domain/status";
import { cn } from "@/lib/utils";

const LABELS = {
  active: "Active",
  due_soon: "Due soon",
  overdue: "Overdue",
  lapsed: "Lapsed",
  no_plan: "No plan",
  renewed: "Renewed",
} as const;

const STYLES: Record<keyof typeof LABELS, string> = {
  active: "bg-green-100 text-green-900",
  due_soon: "bg-amber-100 text-amber-900",
  overdue: "bg-red-100 text-red-900",
  lapsed: "bg-zinc-200 text-zinc-800",
  no_plan: "bg-zinc-100 text-zinc-700",
  renewed: "bg-blue-100 text-blue-900",
};

export function badgeKey(s: StatusResult): keyof typeof LABELS {
  return s.upcoming ? "renewed" : s.status;
}

export function StatusBadge({ status, className }: { status: StatusResult; className?: string }) {
  const key = badgeKey(status);
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium", STYLES[key], className)}>
      {LABELS[key]}
    </span>
  );
}
