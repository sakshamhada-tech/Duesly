import { APP_NAME } from "@/lib/brand";
import { GoogleButton } from "./GoogleButton";
import { devSignIn } from "./actions";
import { SignInErrorDetails } from "./SignInErrorDetails";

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

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{APP_NAME}</h1>
        <p className="text-muted-foreground">
          Keep track of memberships and send renewal reminders on WhatsApp in one tap.
        </p>
      </div>

      {error && (
        <div role="alert" className="space-y-1 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <p>{ERROR_MESSAGES[String(error)] ?? DEFAULT_ERROR}</p>
          <SignInErrorDetails reason={String(error)} />
        </div>
      )}

      <GoogleButton />

      {showDevForm && (
        <form action={devSignIn} className="space-y-3 rounded-xl border border-dashed p-4">
          <p className="text-xs text-muted-foreground">Development only</p>
          <label className="block text-sm">
            Email
            <input
              name="email"
              type="email"
              required
              className="mt-1 block min-h-11 w-full rounded-lg border bg-background px-3"
            />
          </label>
          <label className="block text-sm">
            Password
            <input
              name="password"
              type="password"
              required
              className="mt-1 block min-h-11 w-full rounded-lg border bg-background px-3"
            />
          </label>
          <button type="submit" className="min-h-11 w-full rounded-lg border px-3 text-sm font-medium">
            Dev sign in
          </button>
        </form>
      )}

      <p className="text-xs text-muted-foreground">
        By continuing you agree to our terms and privacy policy.
      </p>
    </main>
  );
}
