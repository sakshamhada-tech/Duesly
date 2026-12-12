import { requireBusiness } from "@/data/business";
import { MemberForm } from "../MemberForm";
import { createMember } from "../actions";

export const metadata = { title: "Add member" };

export default async function NewMemberPage() {
  await requireBusiness();
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Add member</h2>
      <MemberForm action={createMember} submitLabel="Add member" cancelHref="/members" />
    </section>
  );
}
