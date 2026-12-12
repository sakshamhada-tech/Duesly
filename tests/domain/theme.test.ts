import { describe, expect, it } from "vitest";
import { THEME_INIT_SCRIPT, parseThemeChoice, resolveTheme } from "@/lib/theme";

describe("parseThemeChoice", () => {
  it("keeps valid choices", () => {
    expect(parseThemeChoice("dark")).toBe("dark");
    expect(parseThemeChoice("light")).toBe("light");
    expect(parseThemeChoice("system")).toBe("system");
  });
  it("treats anything else as system", () => {
    expect(parseThemeChoice(null)).toBe("system");
    expect(parseThemeChoice("blue")).toBe("system");
    expect(parseThemeChoice(42)).toBe("system");
  });
});

describe("resolveTheme", () => {
  it("follows the device in system mode", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
  it("an explicit choice wins over the device", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

function runScript(getItem: () => string | null, systemDark: boolean) {
  const classes = new Set<string>();
  const root = {
    classList: {
      add: (c: string) => classes.add(c),
      remove: (c: string) => classes.delete(c),
      toggle: (c: string, on?: boolean) => (on ? classes.add(c) : classes.delete(c)),
      contains: (c: string) => classes.has(c),
    },
    style: {} as Record<string, string>,
  };
  const document = { documentElement: root };
  const localStorage = { getItem };
  const matchMedia = () => ({ matches: systemDark });
  new Function("document", "localStorage", "matchMedia", THEME_INIT_SCRIPT)(document, localStorage, matchMedia);
  return { classes, style: root.style };
}

describe("THEME_INIT_SCRIPT", () => {
  it("applies a stored dark choice over a light device", () => {
    const r = runScript(() => "dark", false);
    expect(r.classes.has("dark")).toBe(true);
    expect(r.style.colorScheme).toBe("dark");
  });
  it("follows a dark device when nothing is stored", () => {
    const r = runScript(() => null, true);
    expect(r.classes.has("dark")).toBe(true);
  });
  it("falls back to the device when storage throws", () => {
    const r = runScript(() => {
      throw new Error("blocked");
    }, false);
    expect(r.classes.has("dark")).toBe(false);
    expect(r.style.colorScheme).toBe("light");
  });
  it("applies a stored light choice over a dark device", () => {
    const r = runScript(() => "light", true);
    expect(r.classes.has("dark")).toBe(false);
    expect(r.style.colorScheme).toBe("light");
  });
});
