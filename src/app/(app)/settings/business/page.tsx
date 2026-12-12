import { BackLink } from "@/components/BackLink";
import { requireBusiness } from "@/data/business";
import { BusinessForm } from "./BusinessForm";

export const metadata = { title: "Business & UPI" };

export default async function BusinessPage() {
  const business = await requireBusiness();
  return (
    <section className="space-y-4">
      <BackLink href="/settings" label="Settings" />
      <h1 className="text-xl font-semibold tracking-tight">Business &amp; UPI</h1>
      <BusinessForm name={business.name} type={business.type} upi={business.upiId ?? ""} />
    </section>
  );
}
