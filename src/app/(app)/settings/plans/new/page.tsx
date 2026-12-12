import { requireBusiness } from "@/data/business";
import { PlanForm } from "../PlanForm";

export const metadata = { title: "Add plan" };

export default async function NewPlanPage() {
  await requireBusiness();
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Add plan</h2>
      <PlanForm />
    </section>
  );
}
