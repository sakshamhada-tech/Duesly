import { requireBusiness } from "@/data/business";
import { listAttendanceChecklist } from "@/data/attendance";
import { AttendanceChecklist } from "@/components/AttendanceChecklist";
import { addDays, formatDateIN, todayIST } from "@/domain/dates";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("attendance.pageTitle") };
}

export default async function AttendancePage({ searchParams }: PageProps<"/attendance">) {
  await requireBusiness();
  const { t, locale } = await getT();
  const sp = await searchParams;
  const today = todayIST();
  const dateParam = typeof sp.date === "string" ? sp.date : "";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) && addDays(dateParam, 0) === dateParam && dateParam <= today ? dateParam : today;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const needle = q.toLowerCase();
  const digits = q.replace(/\D/g, "");

  const all = await listAttendanceChecklist(date);
  const rows = all.filter((r) => !q || r.name.toLowerCase().includes(needle) || (digits.length > 0 && (r.phone ?? "").replace(/\D/g, "").includes(digits)));

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">{t("attendance.title")}</h1>
      <form method="get" className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-medium">
          {t("attendance.date")}
          <input type="date" name="date" defaultValue={date} max={today} className="mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base" />
        </label>
        <label className="block text-sm font-medium">
          {t("attendance.search")}
          <input type="search" name="q" defaultValue={q} placeholder={t("attendance.searchPlaceholder")} className="mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base" />
        </label>
        <button type="submit" className="col-span-2 min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm font-medium">
          {t("attendance.show")}
        </button>
      </form>
      <p className="text-sm text-muted-foreground">{date === today ? t("attendance.today") : formatDateIN(date, locale)}</p>
      <AttendanceChecklist key={`${date}|${q}`} rows={rows} date={date} />
    </section>
  );
}
