import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata = { title: "Archived members" };

export default async function ArchivedMembersPage() {
  await requireBusiness();
  const supabase = await createServerSupabase();
  const rows = await fetchAllPages<{ id: string; name: string }>((from, to) =>
    supabase.from("members").select("id,name").not("archived_at", "is", null).order("name", { ascending: true }).order("id").range(from, to),
  );
  return (
    <section className="space-y-4">
      <Link href="/members" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">← Members</Link>
      <h1 className="text-xl font-semibold tracking-tight">Archived members</h1>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">No archived members.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/members/${r.id}`} className="lift flex min-h-12 items-center rounded-2xl bg-card px-4 shadow-card">
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
