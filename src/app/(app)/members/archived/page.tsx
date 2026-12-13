import Link from "next/link";
import { getT } from "@/i18n/server";
import { ERASED_MEMBER_NAME } from "@/lib/memberDisplay";
import { requireBusiness } from "@/data/business";
import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("members.archived.pageTitle") };
}

export default async function ArchivedMembersPage() {
  await requireBusiness();
  const { t } = await getT();
  const supabase = await createServerSupabase();
  const rows = await fetchAllPages<{ id: string; name: string }>((from, to) =>
    supabase.from("members").select("id,name").not("archived_at", "is", null).order("name", { ascending: true }).order("id").range(from, to),
  );
  return (
    <section className="space-y-4">
      <Link href="/members" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">← {t("shell.members")}</Link>
      <h1 className="text-xl font-semibold tracking-tight">{t("members.archived.title")}</h1>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t("members.archived.empty")}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/members/${r.id}`} className="lift flex min-h-12 items-center rounded-2xl bg-card px-4 shadow-card">
                {r.name === ERASED_MEMBER_NAME ? t("plan.erasedMember") : r.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
