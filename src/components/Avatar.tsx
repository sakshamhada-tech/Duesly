import { avatarColor, initials, type AvatarColor } from "@/lib/avatar";

// Literal classes (not style="…"): the production CSP blocks inline style attributes.
const SIZES = { 24: "size-6 text-[9px]", 32: "size-8 text-xs", 40: "size-10 text-[15px]", 56: "size-14 text-[21px]" } as const;
const COLORS: Record<AvatarColor, string> = {
  "#1e2a4a": "bg-[#1e2a4a]",
  "#c2410c": "bg-[#c2410c]",
  "#be123c": "bg-[#be123c]",
  "#7c3aed": "bg-[#7c3aed]",
  "#0e7490": "bg-[#0e7490]",
  "#15803d": "bg-[#15803d]",
  "#a21caf": "bg-[#a21caf]",
  "#1d4ed8": "bg-[#1d4ed8]",
};

/** Initials in a coloured circle. Decorative: the name is always shown next to it. */
export function Avatar({ name, size = 40 }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <span aria-hidden className={`inline-grid shrink-0 place-items-center rounded-full font-bold text-white ${SIZES[size]} ${COLORS[avatarColor(name)]}`}>
      {initials(name)}
    </span>
  );
}
