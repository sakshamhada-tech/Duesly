import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { GoogleButton } from "@/app/login/GoogleButton";
import { SignInHero } from "@/components/signin/SignInHero";
import { AgreeCheckbox, AgreeProvider } from "@/components/legal/AgreeCheckbox";
import { TryDemoButton } from "@/components/demo/TryDemoButton";

export default async function Landing() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user && (await getCurrentBusiness())) redirect("/home");

  return (
    <AgreeProvider>
    <SignInHero
      actions={
        <>
          <AgreeCheckbox tone="dark" />
          <GoogleButton variant="dark" />
          <TryDemoButton />
        </>
      }
    />
    </AgreeProvider>
  );
}
