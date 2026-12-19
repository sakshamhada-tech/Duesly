import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-prose flex-1 space-y-4 px-6 py-10">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">← {APP_NAME}</Link>
      <h1 className="text-2xl font-semibold">Terms</h1>
      <p>{APP_NAME} costs ₹199 a month, and your first month is free. There is one plan with everything included. The app may change, and features may be added or removed.</p>
      <p>It is provided as is, without any warranty. We do our best, but we cannot promise it will always be available or error-free, so please keep your own records of what matters (you can export your data any time).</p>
      <p>You are responsible for having your members&apos; consent to store their details here, and for the messages you send them.</p>
      <p>You can stop using {APP_NAME} and delete your account at any time from Settings.</p>
      <p>Questions: <a className="underline" href="mailto:privacy@duesly.example">privacy@duesly.example</a></p>
    </main>
  );
}
