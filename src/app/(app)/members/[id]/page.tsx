import Link from "next/link";
import { getT } from "@/i18n/server";
import { Avatar } from "@/components/Avatar";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/data/business";
import { getMemberDetail } from "@/data/members";
import { MemberStatusCard } from "@/components/MemberStatusCard";
import { ERASED_MEMBER_NAME, formatPhone } from "@/lib/memberDisplay";
import { formatDateIN } from "@/domain/dates";
import { MarkAttendedButton } from "@/components/MarkAttendedButton";
import { listPlans } from "@/data/plans";
import { HistoryList } from "@/components/HistoryList";
import { ArchiveButton } from "../ArchiveButton";
import { RestoreButton } from "../RestoreButton";
import { EraseMemberDialog } from "@/components/EraseMemberDialog";
import { getMemberReminder } from "@/data/reminders";
import { SendReminderButton } from "@/components/SendReminderButton";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("members.detail.pageTitle") };
}

const secondaryBtn = "flex min-h-12 items-center justify-center rounded-xl border bg-card shadow-card px-3 text-sm font-medium";

export default async function MemberDetailPage({ params }: PageProps<"/members/[id]">) {
  const business = await requireBusiness();
  const { t, locale } = await getT();
  const { id } = await params;
  const [detail, plans] = await Promise.all([getMemberDetail(id), listPlans()]);
  if (!detail) notFound();
  const { member, status, subscriptions, payments, attendance, audit } = detail;
  const archived = member.archivedAt !== null;
  const erased = member.name === ERASED_MEMBER_NAME;
  const shownName = erased ? t("plan.erasedMember") : member.name;
  const reminder = archived ? null : await getMemberReminder(member, status);

  return (
    <article className="space-y-5">
      <Link href={archived ? "/members/archived" : "/members"} className="inline-flex min-h-11 items-center text-sm text-muted-foreground">
        ← {archived ? t("members.list.archivedLink") : t("shell.members")}
      </Link>
      {archived && (
        <p data-testid="archived-banner" className="rounded-2xl bg-muted px-4 py-3 text-sm font-medium">
          {erased ? t("members.detail.archivedErased") : t("members.detail.archivedRestore")}
        </p>
      )}
      <header className="flex items-start gap-4">
        <Avatar name={shownName} size={56} />
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight [overflow-wrap:anywhere]">{shownName}</h1>
          <p className="text-muted-foreground">{formatPhone(member.phoneE164)}</p>
          <p className="text-sm text-muted-foreground">{t("members.detail.joined", { date: formatDateIN(member.joinedOn, locale) })}</p>
          {member.notes && <p className="pt-1 text-sm">{member.notes}</p>}
        </div>
      </header>

      <MemberStatusCard status={status} />

      {!archived && (
      <div className="grid grid-cols-2 gap-2">
        <Link href={`/members/${member.id}/pay`} className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground">
          {t("members.detail.recordPayment")}
        </Link>
        <MarkAttendedButton memberId={member.id} prominent={status.inEffect?.kind === "class_pack"} />
        {reminder?.kind === "due" && (
          <div className="space-y-1">
          <SendReminderButton
            memberId={member.id}
            subscriptionId={reminder.subscriptionId}
            trigger={reminder.trigger}
            url={reminder.url}
            label="WhatsApp"
            className="min-h-12 bg-transparent text-foreground border"
          />
          </div>
        )}
        {reminder?.kind === "plain" && (
          <a href={reminder.url} target="_blank" rel="noopener noreferrer" className={secondaryBtn}>
            WhatsApp
          </a>
        )}
        {member.phoneE164 && !business.isDemo && (
          <a href={`tel:${member.phoneE164}`} className={secondaryBtn}>
            {t("members.detail.call")}
          </a>
        )}
      </div>
      )}

      <section className="space-y-2">
        <h3 className="font-semibold">{t("members.detail.history")}</h3>
        <HistoryList subscriptions={subscriptions} payments={payments} attendance={attendance} audit={audit} plans={plans.map((p) => ({ id: p.id, name: p.name }))} readOnly={archived} />
      </section>

      <div className="space-y-2">
        {archived ? (
          !erased && <RestoreButton memberId={member.id} />
        ) : (
          <>
            <Link href={`/members/${member.id}/edit`} className="flex min-h-11 items-center justify-center rounded-xl border bg-card shadow-card px-4 text-sm font-medium">
              {t("members.detail.editMember")}
            </Link>
            <ArchiveButton memberId={member.id} name={member.name} />
          </>
        )}
        {!erased && <EraseMemberDialog memberId={member.id} name={member.name} />}
      </div>
    </article>
  );
}
