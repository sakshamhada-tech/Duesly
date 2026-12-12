import { describe, expect, it } from "vitest";
import { AVATAR_COLORS, avatarColor, initials } from "@/lib/avatar";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrastWithWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);

describe("initials", () => {
  it("uses the first and last words", () => {
    expect(initials("Priya Sharma")).toBe("PS");
    expect(initials("  Arjun  Mehta Rao ")).toBe("AR");
  });
  it("uses one letter for one word, and ? for nothing", () => {
    expect(initials("priya")).toBe("P");
    expect(initials("")).toBe("?");
    expect(initials("   ")).toBe("?");
  });
});

describe("avatarColor", () => {
  it("is stable for the same name, ignoring case and spaces at the ends", () => {
    expect(avatarColor("Priya Sharma")).toBe(avatarColor(" priya sharma "));
  });
  it("always picks from the palette", () => {
    for (let i = 0; i < 200; i++) expect(AVATAR_COLORS).toContain(avatarColor(`Member ${i} ${String.fromCharCode(65 + (i % 26))}`));
  });
  it("every palette colour is readable with white initials (WCAG AA)", () => {
    expect(AVATAR_COLORS).toHaveLength(8);
    for (const c of AVATAR_COLORS) expect(contrastWithWhite(c)).toBeGreaterThanOrEqual(4.5);
  });
});
