import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";
import { legalBackLink, TERMS_VERSION } from "@/lib/legal";

const BACK_LABEL = { settings: "Settings", back: "Back", home: APP_NAME } as const;

/** The shared frame of the Terms and Privacy pages: a back link to where the reader came from. */
export function LegalPage({ title, from, children }: { title: string; from: unknown; children: ReactNode }) {
  const back = legalBackLink(from);
  const updated = new Date(`${TERMS_VERSION}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <main className="legal mx-auto w-full max-w-prose flex-1 space-y-4 px-6 py-10">
      <Link href={back.href} className="inline-flex min-h-11 items-center text-sm text-muted-foreground">
        ← {BACK_LABEL[back.label]}
      </Link>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">Last updated {updated}.</p>
      {children}
    </main>
  );
}

export const h2 = "pt-2 font-semibold";
export const list = "list-disc space-y-1 pl-5";
