import { GoogleButton } from "./GoogleButton";
import { devSignIn } from "./actions";
import { SignInErrorDetails } from "./SignInErrorDetails";
import { SignInHero } from "@/components/signin/SignInHero";
import { inputClass } from "@/lib/ui";

const ERROR_MESSAGES: Record<string, string> = {
  provider: "Google sign-in was cancelled or refused. Please try again.",
  verifier_missing:
    "Sign in has to finish in the same browser it started in. Please start again from this page, and make sure cookies are allowed.",
};
const DEFAULT_ERROR = "Sign in did not work. Please try again.";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const showDevForm = process.env.NODE_ENV !== "production";

  const message = error ? (ERROR_MESSAGES[String(error)] ?? DEFAULT_ERROR) : null;

  return (
    <SignInHero
      actions={(surface) => (
        <>
          {message && (
            <div
              role="alert"
              className={
                surface === "phone"
                  ? "space-y-1 rounded-xl bg-white/10 p-3 text-sm text-red-200"
                  : "space-y-1 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
              }
            >
              <p>{message}</p>
              <SignInErrorDetails reason={String(error)} />
            </div>
          )}

          <GoogleButton variant={surface === "phone" ? "dark" : "auto"} />
        </>
      )}
      footer={
        showDevForm && (
          <form action={devSignIn} className="w-full max-w-xs space-y-3 rounded-2xl bg-card p-4 text-card-foreground shadow-card">
            <p className="text-xs text-muted-foreground">Development only</p>
            <label className="block text-sm">
              Email
              <input name="email" type="email" required className={inputClass} />
            </label>
            <label className="block text-sm">
              Password
              <input name="password" type="password" required className={inputClass} />
            </label>
            <button type="submit" className="min-h-11 w-full rounded-xl border bg-card px-3 text-sm font-medium shadow-card">
              Dev sign in
            </button>
          </form>
        )
      }
    />
  );
}
