import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { APP_NAME } from "@/lib/brand";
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
  if (await getCurrentBusiness()) redirect("/home");

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-8">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{APP_NAME}</p>
        <LanguagePicker variant="light" />
      </div>
      <OnboardingForm />
    </main>
  );
}
