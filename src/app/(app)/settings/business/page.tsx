import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { BusinessForm } from "./BusinessForm";

export const metadata = { title: "Business & UPI" };

export default async function BusinessPage() {
  const business = await requireBusiness();
  return (
    <section className="space-y-4">
      <Link href="/settings" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">← Settings</Link>
      <h1 className="text-xl font-semibold tracking-tight">Business &amp; UPI</h1>
      <BusinessForm name={business.name} type={business.type} upi={business.upiId ?? ""} />
    </section>
  );
}
