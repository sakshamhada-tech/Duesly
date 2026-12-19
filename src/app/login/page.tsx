import { GoogleButton } from "./GoogleButton";
import { TryDemoButton } from "@/components/demo/TryDemoButton";
import { devSignIn } from "./actions";
import { SignInErrorDetails } from "./SignInErrorDetails";
import { SignInHero } from "@/components/signin/SignInHero";
import { AgreeCheckbox, AgreeProvider } from "@/components/legal/AgreeCheckbox";
import { inputClass } from "@/lib/ui";
import { getT } from "@/i18n/server";

const ERROR_KEYS: Record<string, string> = {
  provider: "signin.errors.provider",
  verifier_missing: "signin.errors.verifierMissing",
  demo: "signin.errors.demo",
  demoBusy: "signin.errors.demoBusy",
  demoExpired: "signin.errors.demoExpired",
};

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("signin.pageTitle") };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const showDevForm = process.env.NODE_ENV !== "production";

  const { t } = await getT();
  const message = error ? t(ERROR_KEYS[String(error)] ?? "signin.errors.default") : null;

  return (
    <AgreeProvider>
    <SignInHero
      actions={
        <>
          {message && (
            <div role="alert" className="space-y-1 rounded-xl bg-white/10 p-3 text-left text-sm text-red-200">
              <p>{message}</p>
              {!String(error).startsWith("demo") && <SignInErrorDetails reason={String(error)} />}
            </div>
          )}

          <AgreeCheckbox tone="dark" />
          <GoogleButton variant="dark" />
          <TryDemoButton />
        </>
      }
      footer={
        showDevForm && (
          <form action={devSignIn} className="w-full max-w-xs space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
            <p className="text-xs text-muted-foreground">{t("signin.dev.only")}</p>
            <label className="block text-sm">
              {t("signin.dev.email")}
              <input name="email" type="email" required className={inputClass} />
            </label>
            <label className="block text-sm">
              {t("signin.dev.password")}
              <input name="password" type="password" required className={inputClass} />
            </label>
            <button type="submit" className="min-h-11 w-full rounded-xl border bg-card px-3 text-sm font-medium shadow-card">
              {t("signin.dev.submit")}
            </button>
          </form>
        )
      }
    />
    </AgreeProvider>
  );
}
