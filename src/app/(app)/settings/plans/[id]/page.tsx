import { BackLink } from "@/components/BackLink";
import { getT } from "@/i18n/server";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/data/business";
import { getPlan } from "@/data/plans";
import { PlanForm } from "../PlanForm";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("settings.plans.editTitle") };
}

export default async function EditPlanPage({ params }: PageProps<"/settings/plans/[id]">) {
  await requireBusiness();
  const { t } = await getT();
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan || plan.archivedAt) notFound();
  return (
    <section className="space-y-4">
      <BackLink href="/settings/plans" label={t("settings.plans.title")} />
      <h1 className="text-xl font-semibold tracking-tight">{t("settings.plans.editTitle")}</h1>
      <PlanForm plan={plan} />
    </section>
  );
}
