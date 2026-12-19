import { requireBusiness } from "@/data/business";
import { requireTermsAccepted } from "@/data/terms";
import { AppShell } from "@/components/AppShell";
import { AccountProvider } from "@/components/account/AccountContext";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Redirects to sign-in or onboarding when there is no business yet.
  const business = await requireBusiness();
  // Owners and demo visitors agree to the current Terms and Privacy Policy before using the app.
  await requireTermsAccepted("/home");
  return (
    <AccountProvider businessId={business.id}>
      <AppShell isDemo={business.isDemo}>{children}</AppShell>
    </AccountProvider>
  );
}
