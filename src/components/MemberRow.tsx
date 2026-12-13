import Link from "next/link";
import type { MemberWithStatus } from "@/data/members";
import { StatusBadge } from "./StatusBadge";
import { Avatar } from "./Avatar";
import { ERASED_MEMBER_NAME, endsText, planName } from "@/lib/memberDisplay";
import { getT } from "@/i18n/server";

/** Mobile list row: whole row is one 44px+ tap target. */
export async function MemberRow({ item }: { item: MemberWithStatus }) {
  const { member, status } = item;
  const { t, locale } = await getT();
  const sub = [planName(status) === "—" ? t("plan.noPlan") : planName(status), endsText(status, t, locale)].filter(Boolean).join(" · ");
  const name = member.name === ERASED_MEMBER_NAME ? t("plan.erasedMember") : member.name;
  return (
    <Link href={`/members/${member.id}`} className="lift flex min-h-16 items-center gap-3 rounded-2xl bg-card px-3 py-2.5 shadow-card">
      <Avatar name={name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{name}</span>
        <span className="block truncate text-sm text-muted-foreground">{sub}</span>
      </span>
      <StatusBadge status={status} />
    </Link>
  );
}
