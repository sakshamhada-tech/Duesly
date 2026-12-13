import { BackLink } from "@/components/BackLink";
import { requireBusiness } from "@/data/business";
import { listPlans } from "@/data/plans";
import { listExistingPhones } from "@/data/imports";
import { ImportWizard } from "@/components/import/ImportWizard";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("importer.pageTitle") };
}

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  await requireBusiness();
  const { t } = await getT();
  const [plans, existingPhones, { from }] = await Promise.all([
    listPlans(),
    listExistingPhones(),
    searchParams,
  ]);
  return (
    <section className="space-y-2">
      {from !== "onboarding" && <BackLink href="/settings" label={t("shell.settings")} />}
      <ImportWizard
        existingPhones={existingPhones}
        fromOnboarding={from === "onboarding"}
        plans={plans.map(
          ({ id, name, kind, classCount, durationValue, durationUnit }) => ({
            id,
            name,
            kind,
            classCount,
            durationValue,
            durationUnit,
          }),
        )}
      />
    </section>
  );
}
