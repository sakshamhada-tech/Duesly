import { getT } from "@/i18n/server";
import { requireBusiness } from "@/data/business";
import { MemberForm } from "../MemberForm";
import { createMember } from "../actions";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("members.add.pageTitle") };
}

export default async function NewMemberPage() {
  await requireBusiness();
  const { t } = await getT();
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">{t("members.add.title")}</h1>
      <MemberForm action={createMember} submitLabel={t("members.add.submit")} cancelHref="/members" />
    </section>
  );
}
