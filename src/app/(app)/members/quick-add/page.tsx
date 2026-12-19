import { BackLink } from "@/components/BackLink";
import { QuickAddGrid } from "@/components/quickadd/QuickAddGrid";
import { requireBusiness } from "@/data/business";
import { listExistingPhones } from "@/data/imports";
import { listPlans } from "@/data/plans";
import { todayIST } from "@/domain/dates";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("quickAdd.pageTitle") };
}

export default async function QuickAddPage() {
  await requireBusiness();
  const { t } = await getT();
  const [plans, existingPhones] = await Promise.all([listPlans(), listExistingPhones()]);
  return (
    <section className="space-y-4">
      <BackLink href="/members" label={t("members.list.title")} />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t("quickAdd.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("quickAdd.lead")}</p>
      </div>
      <QuickAddGrid plans={plans} existingPhones={existingPhones} today={todayIST()} />
    </section>
  );
}
