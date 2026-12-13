import type { StatusResult } from "@/domain/status";
import { formatDateIN } from "@/domain/dates";
import { getT } from "@/i18n/server";
import { StatusBadge } from "./StatusBadge";

export async function MemberStatusCard({ status }: { status: StatusResult }) {
  const { t, locale } = await getT();
  const sub = status.inEffect;
  const ended = !(status.daysToExpiry !== null || status.daysSinceExpiry === null);
  return (
    <div data-testid="member-status" className="space-y-2 rounded-2xl bg-card p-4 shadow-card">
      <StatusBadge status={status} />
      {sub ? (
        <>
          <p className="font-medium">{sub.planName}</p>
          <p className="text-sm text-muted-foreground">
            {status.classesLeft !== null && t("members.statusCard.classesLeft", { left: Math.max(status.classesLeft, 0), total: sub.classesTotal ?? 0 })}
            {t(ended ? "members.statusCard.ended" : "members.statusCard.ends", {
              date: formatDateIN(status.lastValidDay && status.daysSinceExpiry !== null ? status.lastValidDay : sub.endDate, locale),
            })}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t("members.statusCard.noPlan")}</p>
      )}
      {status.upcoming && (
        <p className="text-sm text-muted-foreground">
          {t("members.statusCard.next", { plan: status.upcoming.planName, date: formatDateIN(status.upcoming.startDate, locale) })}
        </p>
      )}
    </div>
  );
}
