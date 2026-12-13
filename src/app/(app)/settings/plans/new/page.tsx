import { BackLink } from "@/components/BackLink";
import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { PlanForm } from "../PlanForm";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("settings.plans.newTitle") };
}

export default async function NewPlanPage() {
  await requireBusiness();
  const { t } = await getT();
  return (
    <section className="space-y-4">
      <BackLink href="/settings/plans" label={t("settings.plans.title")} />
      <h1 className="text-xl font-semibold tracking-tight">{t("settings.plans.newTitle")}</h1>
      <PlanForm />
    </section>
  );
}
