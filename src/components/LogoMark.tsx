import { cn } from "@/lib/utils";

/** The LekkaLoop mark: a saffron-to-orange tile with a navy "L". Decorative; pair it with the name. */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid shrink-0 place-items-center bg-gradient-to-br from-[#f59e0b] to-[#f97316] font-black leading-none text-[#1e2a4a]",
        className,
      )}
      style={{ width: size, height: size, borderRadius: size * 0.3, fontSize: size * 0.55 }}
    >
      L
    </span>
  );
}
