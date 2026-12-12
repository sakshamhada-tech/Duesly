import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { getRemindToday } from "@/data/reminders";
import { RemindRow } from "@/components/RemindRow";
import { endsText, planName } from "@/lib/memberDisplay";

export const metadata = { title: "Remind today" };

export default async function RemindPage() {
  await requireBusiness();
  const { t, locale } = await getT();
  const items = await getRemindToday();
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Remind today</h1>
      {items.length === 0 ? (
        <p className="text-muted-foreground">Nobody needs a reminder right now. Nice work!</p>
      ) : (
        <ul className="space-y-3">
          {items.map((i) => (
            <RemindRow
              key={i.member.id}
              memberId={i.member.id}
              name={i.member.name}
              planLine={[planName(i.status), endsText(i.status, t, locale)].filter(Boolean).join(" · ")}
              reason={i.reason}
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
