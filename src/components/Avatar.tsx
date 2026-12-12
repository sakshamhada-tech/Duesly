import { avatarColor, initials } from "@/lib/avatar";

/** Initials in a coloured circle. Decorative: the name is always shown next to it. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  );
}
