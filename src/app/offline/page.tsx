import type { Metadata } from "next";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-3 px-6 py-10 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">You&apos;re offline — connect to save changes</h1>
      <p className="text-muted-foreground">
        LekkaLoop needs an internet connection to show your members and save payments. Check your mobile data or
        Wi-Fi, then try again.
      </p>
    </main>
  );
}
