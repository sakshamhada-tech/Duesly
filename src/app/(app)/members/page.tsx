import { getT } from "@/i18n/server";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { requireBusiness } from "@/data/business";
import { listMembersWithStatus, type MemberWithStatus } from "@/data/members";
import { MemberRow } from "@/components/MemberRow";
import { StatusBadge } from "@/components/StatusBadge";
import { endsShort, formatPhone, planName } from "@/lib/memberDisplay";
import type { MemberStatus } from "@/domain/status";
import { cn } from "@/lib/utils";

export const metadata = { title: "Members" };

const FILTERS: { value: MemberStatus | null; label: string }[] = [
  { value: null, label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "due_soon", label: "Due soon" },
  { value: "active", label: "Active" },
  { value: "lapsed", label: "Lapsed" },
  { value: "no_plan", label: "No plan" },
];

const ORDER: Record<MemberStatus, number> = { overdue: 0, due_soon: 1, active: 2, lapsed: 3, no_plan: 4 };

function urgency(a: MemberWithStatus, b: MemberWithStatus): number {
  const sa = a.status.status;
  const sb = b.status.status;
  if (sa !== sb) return ORDER[sa] - ORDER[sb];
  if (sa === "due_soon") return (a.status.daysToExpiry ?? 0) - (b.status.daysToExpiry ?? 0);
  if (sa === "overdue") return (b.status.daysSinceExpiry ?? 0) - (a.status.daysSinceExpiry ?? 0);
  return a.member.name.localeCompare(b.member.name);
}

export default async function MembersPage({ searchParams }: PageProps<"/members">) {
  await requireBusiness();
  const { t, locale } = await getT();
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const statusParam = typeof sp.status === "string" ? sp.status : null;
  const statusFilter = FILTERS.find((f) => f.value && f.value === statusParam)?.value ?? null;

  const all = await listMembersWithStatus();
  const needle = q.toLowerCase();
  const digits = q.replace(/\D/g, "");
  const items = all
    .filter((i) => !statusFilter || i.status.status === statusFilter)
    .filter(
      (i) =>
        !q ||
        i.member.name.toLowerCase().includes(needle) ||
        (digits.length > 0 && (i.member.phoneE164 ?? "").replace(/\D/g, "").includes(digits)),
    )
    .sort(urgency);

  const hrefFor = (status: string | null) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    const s = p.toString();
    return s ? `/members?${s}` : "/members";
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Members</h1>
        <Link href="/members/new" className="flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground">
          Add member
        </Link>
      </div>

      <form action="/members" role="search" className="flex gap-2">
        {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
        <input
          name="q"
          defaultValue={q}
          type="search"
          aria-label="Search members"
          placeholder="Search by name or phone"
          className="min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base"
        />
        <button type="submit" className="min-h-11 rounded-xl border bg-card shadow-card px-4 text-sm font-medium">
          Search
        </button>
      </form>

      <nav aria-label="Filter by status" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <Link
            key={f.label}
            href={hrefFor(f.value)}
            aria-current={statusFilter === f.value ? "true" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm",
              statusFilter === f.value && "border-primary bg-primary text-primary-foreground",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="text-muted-foreground">
          {all.length === 0 ? "No members yet. Add your first member to get started." : "No members match your search."}
        </p>
      ) : (
        <>
          <ul className="space-y-2 lg:hidden">
            {items.map((i) => (
              <li key={i.member.id}>
                <MemberRow item={i} />
              </li>
            ))}
          </ul>
          <table className="hidden w-full text-left text-sm lg:table">
            <thead className="border-b text-muted-foreground">
              <tr>
                {["Name", "Phone", "Plan", "Ends", "Status"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map(({ member, status }) => (
                <tr key={member.id} className="border-b hover:bg-muted/50">
                  <td className="px-3 py-1">
                    <Link href={`/members/${member.id}`} className="flex min-h-11 items-center gap-3 font-medium">
                      <Avatar name={member.name} size={32} />
                      {member.name}
                    </Link>
                  </td>
                  <td className="px-3 py-1">{formatPhone(member.phoneE164)}</td>
                  <td className="px-3 py-1">{planName(status)}</td>
                  <td className="px-3 py-1">{endsShort(status, t, locale) || "—"}</td>
                  <td className="px-3 py-1">
                    <StatusBadge status={status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <Link href="/members/archived" className="flex min-h-11 items-center justify-center text-sm text-muted-foreground underline">
        Archived members
      </Link>
    </section>
  );
}
