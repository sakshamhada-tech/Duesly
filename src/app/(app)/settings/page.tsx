import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { AppearanceSetting } from "@/components/theme/AppearanceSetting";
import { LanguageSetting } from "@/components/i18n/LanguageSetting";
import { signOut } from "./actions";

export const metadata = { title: "Settings" };

const row = "lift flex min-h-12 items-center rounded-2xl bg-card px-4 font-medium shadow-card";

export default async function SettingsPage() {
  const business = await requireBusiness();
  return (
    <section className="space-y-3">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
      <LanguageSetting />
      <AppearanceSetting />
      <Link href="/settings/business" className={row}>Business &amp; UPI</Link>
      <Link href="/settings/plans" className={row}>Plans</Link>
      <Link href="/settings/reminders" className={row}>Reminder rules</Link>
      <Link href="/settings/templates" className={row}>Message templates</Link>
      <Link href="/settings/import" className={row}>Import members</Link>
      {/* A plain link: this downloads a file, so it must not be client-routed or prefetched. */}
      <a href="/settings/export" download className={row}>Export data</a>
      <DeleteAccountDialog businessName={business.name} />
      <form action={signOut}>
        <button type="submit" className={`${row} w-full`}>Sign out</button>
      </form>
      <p className="pt-2 text-sm text-muted-foreground">
        <Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link>
      </p>
    </section>
  );
}
