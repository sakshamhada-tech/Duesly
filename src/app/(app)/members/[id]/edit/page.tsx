import { notFound } from "next/navigation";
import { requireBusiness } from "@/data/business";
import { getMemberDetail } from "@/data/members";
import { MemberForm } from "../../MemberForm";
import { updateMember } from "../../actions";

export const metadata = { title: "Edit member" };

export default async function EditMemberPage({ params }: PageProps<"/members/[id]/edit">) {
  await requireBusiness();
  const { id } = await params;
  const detail = await getMemberDetail(id);
  if (!detail || detail.member.archivedAt) notFound();
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Edit member</h1>
      <MemberForm member={detail.member} action={updateMember} submitLabel="Save changes" cancelHref={`/members/${id}`} />
    </section>
  );
}
