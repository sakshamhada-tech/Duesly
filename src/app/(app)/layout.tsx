import { requireBusiness } from "@/data/business";
import { AppShell } from "@/components/AppShell";
import { AccountProvider } from "@/components/account/AccountContext";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Redirects to sign-in or onboarding when there is no business yet.
  const business = await requireBusiness();
  return (
    <AccountProvider businessId={business.id}>
      <AppShell isDemo={business.isDemo}>{children}</AppShell>
    </AccountProvider>
  );
}
