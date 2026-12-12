import type { AttendanceItem, AuditItem, PaymentItem } from "@/data/members";
import type { Subscription } from "@/domain/types";
import { formatDateIN, todayIST } from "@/domain/dates";
import { formatINR } from "@/domain/money";
import { EditSubscriptionDialog } from "./EditSubscriptionDialog";
import { VoidPaymentDialog } from "./VoidPaymentDialog";

const METHOD: Record<string, string> = { cash: "Cash", upi: "UPI", bank: "Bank transfer", other: "Other" };
const VERB: Record<string, string> = { edit: "Edited", void: "Voided", cancel: "Cancelled" };

const period = (s: Subscription) => `${formatDateIN(s.startDate)} to ${formatDateIN(s.endDate)}`;

export function HistoryList({
  subscriptions,
  payments,
  attendance,
  audit,
  plans,
  readOnly = false,
}: {
  subscriptions: Subscription[];
  payments: PaymentItem[];
  attendance: AttendanceItem[];
  audit: AuditItem[];
  plans: { id: string; name: string }[];
  readOnly?: boolean;
}) {
  // payments arrive newest first, so the last one seen per subscription is the one that created it
  const creator = new Map<string, string>();
  for (const p of payments) creator.set(p.subscriptionId, p.id);
  const subById = new Map(subscriptions.map((s) => [s.id, s]));
  const subIds = new Set(subscriptions.map((s) => s.id));
  const planOptions = (current: string, currentName: string) =>
    plans.some((p) => p.id === current) ? plans : [...plans, { id: current, name: currentName }];

  const subjectOf = (a: AuditItem): string => {
    if (a.entity === "subscription") {
      const s = subById.get(a.entityId);
      return s ? `${s.planName}, ${period(s)}` : "Membership period";
    }
    const p = payments.find((x) => x.id === a.entityId);
    return p ? `${formatINR(p.amountPaise)} payment` : "Payment";
  };

  if (subscriptions.length === 0 && payments.length === 0 && attendance.length === 0) {
    return <p className="text-sm text-muted-foreground">Payments and attendance will show up here.</p>;
  }

  return (
    <div className="space-y-5">
      {subscriptions.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Membership periods</h4>
          <ul className="space-y-2">
            {subscriptions.map((s) => (
              <li key={s.id} data-testid="subscription-item" className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3 shadow-card text-sm">
                <div className={s.cancelledAt ? "min-w-0 text-muted-foreground" : "min-w-0"}>
                  <p className="truncate font-medium">{s.planName}</p>
                  <p>{period(s)}</p>
                  {s.cancelledAt && <p>Cancelled</p>}
                </div>
                {!s.cancelledAt && !readOnly && (
                  <EditSubscriptionDialog
                    subscription={{ id: s.id, planId: s.planId, kind: s.kind, classesUsed: s.classesUsed, startDate: s.startDate, endDate: s.endDate }}
                    plans={planOptions(s.planId, s.planName)}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {payments.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Payments</h4>
          <ul className="space-y-2">
            {payments.map((p) => {
              const sub = subById.get(p.subscriptionId);
              const canCancelPeriod = creator.get(p.subscriptionId) === p.id && !!sub && sub.cancelledAt === null;
              return (
                <li key={p.id} data-testid="payment-item" className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3 shadow-card text-sm">
                  <div className="min-w-0">
                    <p className={p.voidedAt ? "font-medium line-through text-muted-foreground" : "font-medium"}>
                      {formatINR(p.amountPaise)} · {METHOD[p.method] ?? p.method}
                    </p>
                    <p className="text-muted-foreground">Paid on {formatDateIN(p.paidOn)}</p>
                    {p.note && <p className="text-muted-foreground">{p.note}</p>}
                    {p.voidedAt && (
                      <p className="text-destructive">
                        Voided{p.voidReason ? `: ${p.voidReason}` : ""}
                      </p>
                    )}
                  </div>
                  {!p.voidedAt && !readOnly && <VoidPaymentDialog paymentId={p.id} amountLabel={formatINR(p.amountPaise)} canCancelPeriod={canCancelPeriod} />}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {audit.filter((a) => subIds.has(a.entityId) || payments.some((p) => p.id === a.entityId)).length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Changes</h4>
          <ul className="space-y-1 text-sm">
            {audit
              .filter((a) => subIds.has(a.entityId) || payments.some((p) => p.id === a.entityId))
              .map((a) => (
                <li key={a.id} data-testid="audit-item">
                  {VERB[a.action] ?? a.action} on {formatDateIN(todayIST(new Date(a.at)))}
                  <span className="text-muted-foreground"> · {subjectOf(a)}</span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {attendance.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Attendance</h4>
          <ul className="space-y-1 text-sm">
            {attendance.map((a) => (
              <li key={a.id}>{formatDateIN(a.attendedOn)} · Attended</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
