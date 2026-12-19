import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { getRemindToday, reasonLabel } from "@/data/reminders";
import { RemindRow } from "@/components/RemindRow";
import { endsText, planName } from "@/lib/memberDisplay";
import { DemoPhoneCard } from "@/components/demo/DemoPhoneCard";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("remind.pageTitle") };
}

export default async function RemindPage() {
  const business = await requireBusiness();
  const { t, locale } = await getT();
  const items = await getRemindToday();
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">{t("remind.title")}</h1>
      {business.isDemo && <DemoPhoneCard phone={business.demoPhoneE164} />}
      {items.length === 0 ? (
        <p className="text-muted-foreground">{t("remind.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((i) => (
            <RemindRow
              key={i.member.id}
              memberId={i.member.id}
              name={i.member.name}
              planLine={[planName(i.status), endsText(i.status, t, locale)].filter(Boolean).join(" · ")}
              reason={reasonLabel(i.trigger, i.status, t)}
              subscriptionId={i.subscriptionId}
              trigger={i.trigger}
              message={i.message}
              url={i.url}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
