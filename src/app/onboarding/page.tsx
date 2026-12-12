import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { APP_NAME } from "@/lib/brand";
import { OnboardingForm } from "./OnboardingForm";

export const metadata = { title: "Set up your business" };

export default async function OnboardingPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (await getCurrentBusiness()) redirect("/home");

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-8">
      <p className="text-sm font-medium text-muted-foreground">{APP_NAME}</p>
      <OnboardingForm />
    </main>
  );
}
