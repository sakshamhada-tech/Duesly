import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/data/business";
import { createServerSupabase } from "@/lib/supabase/server";
import { APP_NAME } from "@/lib/brand";
import { GoogleButton } from "@/app/login/GoogleButton";

export default async function Landing() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user && (await getCurrentBusiness())) redirect("/home");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-10">
      <div className="space-y-3">
        <p className="text-sm font-medium text-muted-foreground">{APP_NAME}</p>
        <h1 className="text-3xl font-semibold tracking-tight">Never miss a renewal again</h1>
        <p className="text-muted-foreground">For gyms, libraries, yoga and dance studios across India.</p>
      </div>
      <ul className="space-y-3 text-base">
        <li>See who is due to renew, at a glance.</li>
        <li>Send a WhatsApp reminder in one tap.</li>
        <li>Track payments and class attendance in one place.</li>
      </ul>
      <GoogleButton />
      <p className="text-xs text-muted-foreground">
        <Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link>
      </p>
    </main>
  );
}
