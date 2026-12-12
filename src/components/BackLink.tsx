"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useT } from "@/i18n/client";

/** "‹ Settings" at the top of a sub-page; read out as "Back to Settings". `label` is already translated. */
export function BackLink({ href, label }: { href: string; label: string }) {
  const t = useT();
  return (
    <Link
      href={href}
      aria-label={t("common.backTo", { page: label })}
      className="-ml-1 inline-flex min-h-11 items-center gap-0.5 rounded-lg pr-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ChevronLeft aria-hidden className="size-4" />
      {label}
    </Link>
  );
}
