import { requireBusiness } from "@/data/business";
import { AppShell } from "@/components/AppShell";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const business = await requireBusiness();
  return <AppShell businessName={business.name}>{children}</AppShell>;
}
