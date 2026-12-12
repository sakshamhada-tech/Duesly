import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** "‹ Settings" at the top of a sub-page; read out as "Back to Settings". */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={`Back to ${label}`}
      className="-ml-1 inline-flex min-h-11 items-center gap-0.5 rounded-lg pr-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ChevronLeft aria-hidden className="size-4" />
      {label}
    </Link>
  );
}
