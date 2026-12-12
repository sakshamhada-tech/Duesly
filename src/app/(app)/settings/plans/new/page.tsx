import { BackLink } from "@/components/BackLink";
import { requireBusiness } from "@/data/business";
import { PlanForm } from "../PlanForm";

export const metadata = { title: "Add plan" };

export default async function NewPlanPage() {
  await requireBusiness();
  return (
    <section className="space-y-4">
      <BackLink href="/settings/plans" label="Plans" />
      <h1 className="text-xl font-semibold tracking-tight">Add plan</h1>
      <PlanForm />
    </section>
  );
}
