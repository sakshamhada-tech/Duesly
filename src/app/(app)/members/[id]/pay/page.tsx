import { getT } from "@/i18n/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/data/business";
import { getMemberDetail } from "@/data/members";
import { describePlan, listPlans } from "@/data/plans";
import { PaymentForm } from "@/components/PaymentForm";
import { defaultRenewalStart } from "@/domain/renewal";
import { isEnded } from "@/domain/status";
import { formatDateIN, todayIST } from "@/domain/dates";
import { formatINR } from "@/domain/money";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("payments.pageTitle") };
}

export default async function PayPage({ params }: PageProps<"/members/[id]/pay">) {
  await requireBusiness();
  const { t, locale } = await getT();
  const { id } = await params;
  const detail = await getMemberDetail(id);
  if (!detail || detail.member.archivedAt) notFound();
  // Cheapest first: plans created together share a timestamp, so creation order is not reliable.
  const plans = (await listPlans()).sort((a, b) => a.pricePaise - b.pricePaise || a.name.localeCompare(b.name));
  const today = todayIST();

  const live = detail.subscriptions.filter((s) => s.cancelledAt === null);
  // Renew after the furthest-ahead period that has not ended yet, so periods never overlap.
  const running = live.filter((s) => !isEnded(s, today)).sort((a, b) => b.endDate.localeCompare(a.endDate));
  const defaultStart = defaultRenewalStart(running[0] ?? null, today);
  const inEffect = detail.status.inEffect;
  const defaultPlanId = plans.find((p) => p.id === inEffect?.planId)?.id ?? plans[0]?.id ?? "";
  const subscriptions = live.map((s) => ({ id: s.id, label: `${s.planName} · ${t("payments.periodRange", { from: formatDateIN(s.startDate, locale), to: formatDateIN(s.endDate, locale) })}` }));

  return (
    <section className="space-y-4">
      <Link href={`/members/${id}`} className="inline-flex min-h-11 items-center text-sm text-muted-foreground">
        ← {detail.member.name}
      </Link>
      <h1 className="text-xl font-semibold tracking-tight">{t("payments.title")}</h1>
      {plans.length === 0 ? (
        <p className="text-muted-foreground">
          {t("payments.noPlansBefore")}{" "}
          <Link href="/settings/plans/new" className="underline">
            {t("payments.addPlan")}
          </Link>{" "}
          {t("payments.noPlansAfter")}
        </p>
      ) : (
        <PaymentForm
          memberId={id}
          plans={plans.map((p) => ({
            id: p.id,
            name: p.name,
            pricePaise: p.pricePaise,
            durationValue: p.durationValue,
            durationUnit: p.durationUnit,
            label: `${formatINR(p.pricePaise)} · ${describePlan(p, t)}`,
          }))}
          subscriptions={subscriptions}
          defaultPlanId={defaultPlanId}
          defaultStart={defaultStart}
          defaultSubscriptionId={inEffect && inEffect.cancelledAt === null ? inEffect.id : null}
          currentEnd={running[0]?.endDate ?? null}
          today={today}
        />
      )}
    </section>
  );
}
