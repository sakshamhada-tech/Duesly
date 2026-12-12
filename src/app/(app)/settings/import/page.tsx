import { BackLink } from "@/components/BackLink";
import { requireBusiness } from "@/data/business";
import { listPlans } from "@/data/plans";
import { listExistingPhones } from "@/data/imports";
import { ImportWizard } from "@/components/import/ImportWizard";

export const metadata = { title: "Import members" };

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  await requireBusiness();
  const [plans, existingPhones, { from }] = await Promise.all([
    listPlans(),
    listExistingPhones(),
    searchParams,
  ]);
  return (
    <section className="space-y-2">
      {from !== "onboarding" && <BackLink href="/settings" label="Settings" />}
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
