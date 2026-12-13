import { BackLink } from "@/components/BackLink";
import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { BusinessForm } from "./BusinessForm";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("settings.business.title") };
}

export default async function BusinessPage() {
  const business = await requireBusiness();
  const { t } = await getT();
  return (
    <section className="space-y-4">
      <BackLink href="/settings" label={t("shell.settings")} />
      <h1 className="text-xl font-semibold tracking-tight">{t("settings.business.title")}</h1>
      <BusinessForm name={business.name} type={business.type} upi={business.upiId ?? ""} />
    </section>
  );
}
