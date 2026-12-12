import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { listMembersWithStatus } from "@/data/members";
import { getRemindToday } from "@/data/reminders";
import { sumPaymentsThisMonth } from "@/data/payments";
import { formatINR } from "@/domain/money";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const business = await requireBusiness();
  const [members, remind, collected] = await Promise.all([listMembersWithStatus(), getRemindToday(), sumPaymentsThisMonth()]);

  // Members with an upcoming renewal count as Active.
  const counts = { overdue: 0, due_soon: 0, active: 0, lapsed: 0 };
  for (const { status } of members) {
    if (status.status in counts) counts[status.status as keyof typeof counts]++;
  }
  const tiles = [
    { key: "overdue", label: "Overdue" },
    { key: "due_soon", label: "Due soon" },
    { key: "active", label: "Active" },
    { key: "lapsed", label: "Lapsed" },
  ] as const;

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">{business.name}</h1>

      <Link href="/remind" className="flex min-h-14 items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground">
        <span className="font-medium">Remind today {remind.length}</span>
        <span aria-hidden className="text-xl">
          ›
        </span>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <Link key={t.key} href={`/members?status=${t.key}`} className="flex min-h-16 flex-col justify-center rounded-xl border p-3">
            <span className="text-sm text-muted-foreground">{t.label}</span>
            <span className="text-2xl font-semibold">{counts[t.key]}</span>
          </Link>
        ))}
      </div>

      <div data-testid="collected" className="rounded-xl border p-4">
        <p className="text-sm text-muted-foreground">Collected this month</p>
        <p className="text-2xl font-semibold">
          {formatINR(collected.paise)}{" "}
          <span className="text-base font-normal text-muted-foreground">
            ({collected.count} {collected.count === 1 ? "payment" : "payments"})
          </span>
        </p>
      </div>
    </section>
  );
}
