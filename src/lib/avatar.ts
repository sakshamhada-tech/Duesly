/** Avatar backgrounds: each is readable with white initials (≥ 4.5:1), in light and dark themes. */
export const AVATAR_COLORS = [
  "#1e2a4a", // navy
  "#c2410c", // saffron-orange
  "#be123c", // rose
  "#7c3aed", // violet
  "#0e7490", // cyan
  "#15803d", // green
  "#a21caf", // fuchsia
  "#1d4ed8", // blue
] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** Picks a colour from the name, so a member keeps the same colour everywhere. */
export function avatarColor(name: string): (typeof AVATAR_COLORS)[number] {
  const key = name.trim().toLowerCase();
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
