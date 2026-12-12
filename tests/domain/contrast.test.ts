import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Reads the hex colour tokens from globals.css for each theme and checks WCAG AA contrast.
const css = readFileSync(path.resolve(__dirname, "../../src/app/globals.css"), "utf8");
function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]] = m[2];
  return out;
}
const themes = { light: tokens(":root"), dark: { ...tokens(":root"), ...tokens(".dark") } };

function lum(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe.each(Object.entries(themes))("%s theme contrast", (_name, t) => {
  const pairs: [string, string, number][] = [
    ["destructive-foreground", "destructive", 4.5], // solid delete/confirm buttons
    ["muted-foreground", "muted", 4.5], // inactive Appearance options
    ["muted-foreground", "background", 4.5],
    ["muted-foreground", "card", 4.5],
    ["foreground", "background", 4.5],
    ["ring", "background", 3], // focus rings (non-text, WCAG 1.4.11)
    ["ring", "card", 3],
    ["input", "card", 3], // form field edges
  ];
  it.each(pairs)("%s on %s ≥ %s:1", (fg, bg, min) => {
    expect(t[fg], `--${fg} is a hex token`).toMatch(/^#/);
    expect(t[bg], `--${bg} is a hex token`).toMatch(/^#/);
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min);
  });
});
