import { BackLink } from "@/components/BackLink";
import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { RulesForm } from "./RulesForm";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("settings.reminders.title") };
}

export default async function RemindersPage() {
  const { reminders } = await requireBusiness();
  const { t } = await getT();
  return (
    <section className="space-y-4">
      <BackLink href="/settings" label={t("shell.settings")} />
      <h1 className="text-xl font-semibold tracking-tight">{t("settings.reminders.title")}</h1>
      <RulesForm r={reminders} />
    </section>
  );
}
