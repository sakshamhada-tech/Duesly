import { getT } from "@/i18n/server";

/** Shown instantly while an app page loads on the server (prefetched with each link). */
export default async function Loading() {
  const { t } = await getT();
  const block = "rounded-2xl bg-card shadow-card motion-safe:animate-pulse";
  return (
    <div role="status" aria-label={t("common.loading")} className="space-y-4">
      <div className="space-y-2">
        <div className="h-4 w-28 rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="h-7 w-48 rounded-lg bg-muted motion-safe:animate-pulse" />
      </div>
      <div className={`h-28 ${block}`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-20 ${block}`} />
        ))}
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-16 ${block}`} />
        ))}
      </div>
    </div>
  );
}
