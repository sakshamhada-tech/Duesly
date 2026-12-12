import type { StatusResult } from "@/domain/status";
import { formatDateIN } from "@/domain/dates";
import { StatusBadge } from "./StatusBadge";

export function MemberStatusCard({ status }: { status: StatusResult }) {
  const sub = status.inEffect;
  return (
    <div data-testid="member-status" className="space-y-2 rounded-2xl bg-card p-4 shadow-card">
      <StatusBadge status={status} />
      {sub ? (
        <>
          <p className="font-medium">{sub.planName}</p>
          <p className="text-sm text-muted-foreground">
            {status.classesLeft !== null && `${Math.max(status.classesLeft, 0)} of ${sub.classesTotal} classes left · `}
            {status.daysToExpiry !== null || status.daysSinceExpiry === null ? "Ends" : "Ended"} {formatDateIN(status.lastValidDay && status.daysSinceExpiry !== null ? status.lastValidDay : sub.endDate)}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">This member has no plan yet.</p>
      )}
      {status.upcoming && (
        <p className="text-sm text-muted-foreground">
          Next: {status.upcoming.planName} from {formatDateIN(status.upcoming.startDate)}
        </p>
      )}
    </div>
  );
}
