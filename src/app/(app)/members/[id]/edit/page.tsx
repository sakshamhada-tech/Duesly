import { notFound } from "next/navigation";
import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { getMemberDetail } from "@/data/members";
import { MemberForm } from "../../MemberForm";
import { updateMember } from "../../actions";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("members.edit.pageTitle") };
}

export default async function EditMemberPage({ params }: PageProps<"/members/[id]/edit">) {
  await requireBusiness();
  const { t } = await getT();
  const { id } = await params;
  const detail = await getMemberDetail(id);
  if (!detail || detail.member.archivedAt) notFound();
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">{t("members.edit.title")}</h1>
      <MemberForm member={detail.member} action={updateMember} submitLabel={t("members.edit.submit")} cancelHref={`/members/${id}`} />
    </section>
  );
}
