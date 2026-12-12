import { requireBusiness } from "@/data/business";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const business = await requireBusiness();
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-semibold">Welcome to {business.name}</h2>
      <p className="text-muted-foreground">Your renewals and reminders will show up here.</p>
    </section>
  );
}
