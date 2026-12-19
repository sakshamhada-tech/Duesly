import { LEGAL } from "@/lib/legal";
import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { AppearanceSetting } from "@/components/theme/AppearanceSetting";
import { LanguageSetting } from "@/components/i18n/LanguageSetting";
import { signOut } from "./actions";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("shell.settings") };
}

const row = "lift flex min-h-12 items-center rounded-2xl bg-card px-4 font-medium shadow-card";

export default async function SettingsPage() {
  const business = await requireBusiness();
  const { t } = await getT();
  return (
    <section className="space-y-3">
      <h1 className="text-xl font-semibold tracking-tight">{t("shell.settings")}</h1>
      <LanguageSetting />
      <AppearanceSetting />
      <Link href="/settings/business" className={row}>{t("settings.rows.business")}</Link>
      <Link href="/settings/plans" className={row}>{t("settings.rows.plans")}</Link>
      <Link href="/settings/reminders" className={row}>{t("settings.rows.reminders")}</Link>
      <Link href="/settings/templates" className={row}>{t("settings.rows.templates")}</Link>
      <Link href="/settings/import" className={row}>{t("shell.importMembers")}</Link>
      {/* A plain link: this downloads a file, so it must not be client-routed or prefetched. */}
      <a href="/settings/export" download className={row}>{t("settings.rows.export")}</a>
      <a href={`mailto:${LEGAL.email}?subject=${encodeURIComponent("Duesly help")}`} className={row}>{t("settings.rows.support")}</a>
      <form action={signOut}>
        <button type="submit" className={`${row} w-full`}>{t("settings.rows.signOut")}</button>
      </form>
      <div className="pt-3">
        <DeleteAccountDialog businessName={business.name} />
      </div>
      <p className="pt-2 text-sm text-muted-foreground">
        <Link href="/privacy?from=settings" className="underline">{t("common.privacy")}</Link> · <Link href="/terms?from=settings" className="underline">{t("common.terms")}</Link> · <Link href="/refunds?from=settings" className="underline">{t("common.refunds")}</Link>
      </p>
    </section>
  );
}
