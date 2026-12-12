import Link from "next/link";
import type { MemberWithStatus } from "@/data/members";
import { StatusBadge } from "./StatusBadge";
import { Avatar } from "./Avatar";
import { endsText, planName } from "@/lib/memberDisplay";

/** Mobile list row: whole row is one 44px+ tap target. */
export function MemberRow({ item }: { item: MemberWithStatus }) {
  const { member, status } = item;
  const sub = [planName(status) === "—" ? "No plan" : planName(status), endsText(status)].filter(Boolean).join(" · ");
  return (
    <Link href={`/members/${member.id}`} className="lift flex min-h-16 items-center gap-3 rounded-2xl bg-card px-3 py-2.5 shadow-card">
      <Avatar name={member.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{member.name}</span>
        <span className="block truncate text-sm text-muted-foreground">{sub}</span>
      </span>
      <StatusBadge status={status} />
    </Link>
  );
}
