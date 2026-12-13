import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { listMembersWithStatus } from "@/data/members";
import { getRemindToday } from "@/data/reminders";
import { sumPaymentsThisMonth } from "@/data/payments";
import { formatINR } from "@/domain/money";
import { Greeting } from "@/components/Greeting";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("home.pageTitle") };
}

export default async function HomePage() {
  const business = await requireBusiness();
  const { t } = await getT();
  const [members, remind, collected] = await Promise.all([listMembersWithStatus(), getRemindToday(), sumPaymentsThisMonth()]);

  // Members with an upcoming renewal count as Active.
  const counts = { overdue: 0, due_soon: 0, active: 0, lapsed: 0 };
  for (const { status } of members) {
    if (status.status in counts) counts[status.status as keyof typeof counts]++;
  }
  const tiles = [
    { key: "overdue", label: t("home.tiles.overdue"), dot: "bg-status-overdue-dot" },
    { key: "due_soon", label: t("home.tiles.dueSoon"), dot: "bg-status-due-soon-dot" },
    { key: "active", label: t("home.tiles.active"), dot: "bg-status-active-dot" },
    { key: "lapsed", label: t("home.tiles.lapsed"), dot: "bg-status-lapsed-dot" },
  ] as const;

  return (
    <section className="space-y-4">
      <div>
        <Greeting className="min-h-5 text-sm text-muted-foreground" />
        <h1 className="truncate text-2xl font-bold tracking-tight">{business.name}</h1>
      </div>

      <Link
        href="/remind"
        className="lift block rounded-2xl bg-gradient-to-br from-brand to-brand-2 p-5 text-white shadow-lg shadow-brand/25"
      >
        <span className="text-sm text-white/80">{t("home.remindToday")}</span>
        <span className="mt-1 flex items-center justify-between gap-3">
          <span className="text-4xl font-bold tabular-nums">{remind.length}</span>
          <span aria-hidden className="rounded-full bg-saffron px-4 py-2 text-sm font-semibold text-saffron-foreground">
            {t("home.sendReminders")}
          </span>
        </span>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map((tile) => (
          <Link key={tile.key} href={`/members?status=${tile.key}`} className="lift flex min-h-20 flex-col justify-center rounded-2xl bg-card p-4 shadow-card">
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span aria-hidden className={`size-2 rounded-full ${tile.dot}`} />
              {tile.label}
            </span>
            <span className="mt-1 text-2xl font-bold tabular-nums">{counts[tile.key]}</span>
          </Link>
        ))}
      </div>

      <div data-testid="collected" className="rounded-2xl bg-card p-5 shadow-card">
        <p className="text-sm text-muted-foreground">{t("home.collectedThisMonth")}</p>
        <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">{formatINR(collected.paise)}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {t("home.payments", { count: collected.count })}
        </p>
      </div>
    </section>
  );
}
