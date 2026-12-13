import { BackLink } from "@/components/BackLink";
import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { TemplatesForm } from "./TemplatesForm";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("templates.title") };
}

export default async function TemplatesPage() {
  const b = await requireBusiness();
  const { t } = await getT();
  return (
    <section className="space-y-4">
      <BackLink href="/settings" label={t("shell.settings")} />
      <h1 className="text-xl font-semibold tracking-tight">{t("templates.title")}</h1>
      <p className="text-sm text-muted-foreground">
        {/* No values passed, so the {placeholders} are shown as written. */}
        {t("templates.intro")}
      </p>
      <TemplatesForm templates={b.templates} businessName={b.name} upi={b.upiId} />
    </section>
  );
}
