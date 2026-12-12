import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { TemplatesForm } from "./TemplatesForm";

export const metadata = { title: "Message templates" };

export default async function TemplatesPage() {
  const b = await requireBusiness();
  return (
    <section className="space-y-4">
      <Link href="/settings" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">← Settings</Link>
      <h1 className="text-xl font-semibold tracking-tight">Message templates</h1>
      <p className="text-sm text-muted-foreground">
        These are the WhatsApp messages Remind today fills in. Use {"{name}"}, {"{business}"}, {"{plan}"}, {"{end_date}"}, {"{amount}"}, {"{upi}"} and {"{classes_left}"}.
      </p>
      <TemplatesForm templates={b.templates} businessName={b.name} upi={b.upiId} />
    </section>
  );
}
