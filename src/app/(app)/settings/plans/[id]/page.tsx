import { BackLink } from "@/components/BackLink";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/data/business";
import { getPlan } from "@/data/plans";
import { PlanForm } from "../PlanForm";

export const metadata = { title: "Edit plan" };

export default async function EditPlanPage({ params }: PageProps<"/settings/plans/[id]">) {
  await requireBusiness();
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan || plan.archivedAt) notFound();
  return (
    <section className="space-y-4">
      <BackLink href="/settings/plans" label="Plans" />
      <h1 className="text-xl font-semibold tracking-tight">Edit plan</h1>
      <PlanForm plan={plan} />
    </section>
  );
}
