import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/data/business";
import { getMemberDetail } from "@/data/members";
import { MemberStatusCard } from "@/components/MemberStatusCard";
import { formatPhone } from "@/lib/memberDisplay";
import { formatDateIN } from "@/domain/dates";
import { formatINR } from "@/domain/money";
import { ArchiveButton } from "../ArchiveButton";

export const metadata = { title: "Member" };

const disabledBtn = "flex min-h-12 items-center justify-center rounded-xl border px-3 text-sm font-medium opacity-50";

export default async function MemberDetailPage({ params }: PageProps<"/members/[id]">) {
  await requireBusiness();
  const { id } = await params;
  const detail = await getMemberDetail(id);
  if (!detail || detail.member.archivedAt) notFound();
  const { member, status, payments, attendance } = detail;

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
        {/* Filled in by later tasks */}
        <button type="button" disabled className={disabledBtn}>
          Record payment
        </button>
        <button type="button" disabled className={disabledBtn}>
          Mark attended
        </button>
        <button type="button" disabled className={`${disabledBtn} col-span-2`}>
          WhatsApp
        </button>
      </div>

      <section className="space-y-2">
        <h3 className="font-semibold">History</h3>
        {payments.length === 0 && attendance.length === 0 ? (
          <p className="text-sm text-muted-foreground">Payments and attendance will show up here.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {payments.map((p) => (
              <li key={p.id}>
                {formatDateIN(p.paidOn)} · {formatINR(p.amountPaise)} ({p.method}){p.voidedAt ? " · voided" : ""}
              </li>
            ))}
            {attendance.map((a) => (
              <li key={a.id}>{formatDateIN(a.attendedOn)} · Attended</li>
            ))}
          </ul>
        )}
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
