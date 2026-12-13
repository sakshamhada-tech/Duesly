import type { Metadata } from "next";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("errors.offline.pageTitle") };
}

export default async function OfflinePage() {
  const { t } = await getT();
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-3 px-6 py-10 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{t("errors.offline.title")}</h1>
      <p className="text-muted-foreground">{t("errors.offline.body")}</p>
    </main>
  );
}
