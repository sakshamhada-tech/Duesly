import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-prose flex-1 space-y-4 px-6 py-10">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-muted-foreground">← {APP_NAME}</Link>
      <h1 className="text-2xl font-semibold">Privacy</h1>
      <h2 className="font-semibold">What we store</h2>
      <p>For your business: its name, type and UPI ID, and your Google sign-in email. For your members: their name, phone number, notes you add, plans, payments and attendance.</p>
      <h2 className="font-semibold">Who is responsible</h2>
      <p>{APP_NAME} processes your members&apos; details on your behalf, only to run the app for you. You decide what to store. We do not sell data or use it for advertising, and we never message your members ourselves. Reminders are sent by you, from your own WhatsApp.</p>
      <h2 className="font-semibold">Your choices</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Export:</strong> Settings → Export data gives you everything as CSV files.</li>
        <li><strong>Erase a member:</strong> on a member&apos;s page, Erase member removes their name, phone, notes and attendance. Payment amounts and dates stay, without their name, so your totals remain correct.</li>
        <li><strong>Delete your account:</strong> Settings → Delete account permanently removes your business and all your member data. Your Google sign-in record (your email) stays with our authentication provider until you ask us to remove it at <a className="underline" href="mailto:privacy@lekkaloop.example">privacy@lekkaloop.example</a>.</li>
      </ul>
      <h2 className="font-semibold">Contact</h2>
      <p>Questions or requests: <a className="underline" href="mailto:privacy@lekkaloop.example">privacy@lekkaloop.example</a></p>
    </main>
  );
}
