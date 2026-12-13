import { getT } from "@/i18n/server";
import { BackLink } from "@/components/BackLink";
import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { describePlan, listPlans } from "@/data/plans";
import { formatINR } from "@/domain/money";
import { ArchivePlanButton } from "./ArchivePlanButton";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("settings.plans.title") };
}

export default async function PlansPage() {
  await requireBusiness();
  const { t } = await getT();
  const plans = await listPlans();
  return (
    <section className="space-y-4">
      <BackLink href="/settings" label={t("shell.settings")} />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{t("settings.plans.title")}</h1>
        <Link href="/settings/plans/new" className="flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground">
          {t("settings.plans.add")}
        </Link>
      </div>
      {plans.length === 0 ? (
        <p className="text-muted-foreground">{t("settings.plans.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {plans.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3 shadow-card">
              <div className="min-w-0">
                <p className="truncate font-medium">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatINR(p.pricePaise)} · {describePlan(p, t)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link href={`/settings/plans/${p.id}`} className="flex min-h-11 items-center rounded-xl border bg-card shadow-card px-3 text-sm">
                  {t("settings.plans.edit")}
                </Link>
                <ArchivePlanButton id={p.id} name={p.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
