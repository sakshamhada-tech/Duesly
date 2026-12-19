import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { Wordmark } from "@/components/brand/Logo";
import { LanguagePicker } from "@/components/i18n/LanguagePicker";
import { signOut } from "@/app/(app)/settings/actions";
import { safeNextPath, TERMS_VERSION } from "@/lib/legal";
import { getT } from "@/i18n/server";
import { AgreeForm } from "./AgreeForm";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("legal.agree.pageTitle") };
}

/** Everyone agrees to the current Terms of Use and Privacy Policy before using Duesly. */
export default async function AgreePage({ searchParams }: PageProps<"/agree">) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const next = safeNextPath((await searchParams).next);
  const { data: accepted } = await supabase.rpc("has_accepted_terms", { p_version: TERMS_VERSION });
  if (accepted === true) redirect(next);

  const { t, locale } = await getT();
  const date = new Date(`${TERMS_VERSION}T00:00:00Z`).toLocaleDateString(locale === "en" ? "en-IN" : `${locale}-IN`, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-5 py-8">
      <div className="flex items-center justify-between gap-3">
        <Wordmark className="h-8" />
        <LanguagePicker variant="light" />
      </div>
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">{t("legal.agree.title")}</h1>
        <p className="text-muted-foreground">{t("legal.agree.lead")}</p>
        <p className="text-sm text-muted-foreground">{t("legal.agree.updated", { date })}</p>
      </div>
      <AgreeForm next={next} />
      <form action={signOut}>
        <button type="submit" className="min-h-11 w-full text-sm text-muted-foreground underline underline-offset-2">
          {t("legal.agree.notNow")}
        </button>
      </form>
    </main>
  );
}
