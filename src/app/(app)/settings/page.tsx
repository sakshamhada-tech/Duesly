import Link from "next/link";
import { requireBusiness } from "@/data/business";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireBusiness();
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Settings</h2>
      <Link href="/settings/plans" className="flex min-h-12 items-center rounded-xl border px-4 font-medium">
        Plans
      </Link>
      <Link href="/settings/import" className="flex min-h-12 items-center rounded-xl border px-4 font-medium">
        Import members
      </Link>
    </section>
  );
}
