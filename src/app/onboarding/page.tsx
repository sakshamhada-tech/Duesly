import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/data/business";
import { requireTermsAccepted } from "@/data/terms";
import { createServerSupabase } from "@/lib/supabase/server";
import { Wordmark } from "@/components/brand/Logo";
import { OnboardingForm } from "./OnboardingForm";
import { getT } from "@/i18n/server";
import { LanguagePicker } from "@/components/i18n/LanguagePicker";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("onboarding.pageTitle") };
}

export default async function OnboardingPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  // Demo visitors never set up a real business: their demo was cleaned up, so start again.
  if (user.is_anonymous) redirect("/demo/expired");
  if (await getCurrentBusiness()) redirect("/home");
  await requireTermsAccepted("/onboarding");

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-8">
      <div className="flex items-center justify-between gap-3">
        <Wordmark className="h-8" />
        <LanguagePicker variant="light" />
      </div>
      <OnboardingForm />
    </main>
  );
}
