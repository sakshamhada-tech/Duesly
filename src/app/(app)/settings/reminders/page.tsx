import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { RulesForm } from "./RulesForm";

export const metadata = { title: "Reminder rules" };

export default async function RemindersPage() {
  const { reminders } = await requireBusiness();
  return (
    <section className="space-y-4">
      <Link href="/settings" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">← Settings</Link>
      <h1 className="text-xl font-semibold tracking-tight">Reminder rules</h1>
      <RulesForm r={reminders} />
    </section>
  );
}
