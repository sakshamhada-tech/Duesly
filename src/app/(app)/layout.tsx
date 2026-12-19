import { requireBusiness } from "@/data/business";
import { AppShell } from "@/components/AppShell";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Redirects to sign-in or onboarding when there is no business yet.
  const business = await requireBusiness();
  return <AppShell isDemo={business.isDemo}>{children}</AppShell>;
}
