import Link from "next/link";
import type { MemberWithStatus } from "@/data/members";
import { StatusBadge } from "./StatusBadge";
import { endsText, planName } from "@/lib/memberDisplay";

/** Mobile list row: whole row is one 44px+ tap target. */
export function MemberRow({ item }: { item: MemberWithStatus }) {
  const { member, status } = item;
  const sub = [planName(status) === "—" ? "No plan" : planName(status), endsText(status)].filter(Boolean).join(" · ");
  return (
    <Link href={`/members/${member.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border px-3 py-2">
      <span className="min-w-0">
        <span className="block truncate font-medium">{member.name}</span>
        <span className="block truncate text-sm text-muted-foreground">{sub}</span>
      </span>
      <StatusBadge status={status} />
    </Link>
  );
}
