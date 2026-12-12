import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/data/business";
import { getMemberDetail } from "@/data/members";
import { MemberStatusCard } from "@/components/MemberStatusCard";
import { formatPhone } from "@/lib/memberDisplay";
import { formatDateIN, todayIST } from "@/domain/dates";
import { MarkAttendedButton } from "@/components/MarkAttendedButton";
import { listPlans } from "@/data/plans";
import { HistoryList } from "@/components/HistoryList";
import { ArchiveButton } from "../ArchiveButton";

export const metadata = { title: "Member" };

const disabledBtn = "flex min-h-12 items-center justify-center rounded-xl border px-3 text-sm font-medium opacity-50";

export default async function MemberDetailPage({ params }: PageProps<"/members/[id]">) {
  await requireBusiness();
  const { id } = await params;
  const [detail, plans] = await Promise.all([getMemberDetail(id), listPlans()]);
  if (!detail || detail.member.archivedAt) notFound();
  const { member, status, subscriptions, payments, attendance, audit } = detail;

  return (
    <article className="space-y-5">
      <Link href="/members" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">
        ← Members
      </Link>
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold">{member.name}</h2>
        <p className="text-muted-foreground">{formatPhone(member.phoneE164)}</p>
        <p className="text-sm text-muted-foreground">Joined {formatDateIN(member.joinedOn)}</p>
        {member.notes && <p className="pt-1 text-sm">{member.notes}</p>}
      </header>

      <MemberStatusCard status={status} />

      <div className="grid grid-cols-2 gap-2">
        <Link href={`/members/${member.id}/pay`} className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground">
          Record payment
        </Link>
        <MarkAttendedButton memberId={member.id} today={todayIST()} prominent={status.inEffect?.kind === "class_pack"} />
        {/* WhatsApp is filled in by a later task */}
        <button type="button" disabled className={`${disabledBtn} col-span-2`}>
          WhatsApp
        </button>
      </div>

      <section className="space-y-2">
        <h3 className="font-semibold">History</h3>
        <HistoryList subscriptions={subscriptions} payments={payments} attendance={attendance} audit={audit} plans={plans.map((p) => ({ id: p.id, name: p.name }))} />
      </section>

      <div className="space-y-2">
        <Link href={`/members/${member.id}/edit`} className="flex min-h-11 items-center justify-center rounded-xl border px-4 text-sm font-medium">
          Edit member
        </Link>
        <ArchiveButton memberId={member.id} name={member.name} />
      </div>
    </article>
  );
}
