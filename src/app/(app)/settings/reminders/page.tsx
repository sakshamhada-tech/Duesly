import { BackLink } from "@/components/BackLink";
import { requireBusiness } from "@/data/business";
import { RulesForm } from "./RulesForm";

export const metadata = { title: "Reminder rules" };

export default async function RemindersPage() {
  const { reminders } = await requireBusiness();
  return (
    <section className="space-y-4">
      <BackLink href="/settings" label="Settings" />
      <h1 className="text-xl font-semibold tracking-tight">Reminder rules</h1>
      <RulesForm r={reminders} />
    </section>
  );
}
