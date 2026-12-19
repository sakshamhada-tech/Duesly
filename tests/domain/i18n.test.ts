import { describe, expect, it } from "vitest";
import { LOCALES, negotiateLocale, parseLocale, readSavedLocale } from "@/i18n/config";
import { translate } from "@/i18n/translate";
import { MESSAGES } from "@/i18n/messages";

describe("parseLocale", () => {
  it("accepts supported locales only", () => {
    expect(parseLocale("hi")).toBe("hi");
    expect(parseLocale("kn")).toBe("kn");
    expect(parseLocale("en")).toBe("en");
    expect(parseLocale("fr")).toBeNull();
    expect(parseLocale(undefined)).toBeNull();
  });
});

describe("negotiateLocale", () => {
  it("picks the first supported language from Accept-Language", () => {
    expect(negotiateLocale("kn-IN,kn;q=0.9,en;q=0.8")).toBe("kn");
    expect(negotiateLocale("hi-IN,hi;q=0.9")).toBe("hi");
    expect(negotiateLocale("ta-IN,hi;q=0.8,en;q=0.5")).toBe("hi");
    expect(negotiateLocale("en-US,en;q=0.9")).toBe("en");
  });
  it("falls back to English", () => {
    expect(negotiateLocale("fr-FR")).toBe("en");
    expect(negotiateLocale(null)).toBe("en");
    expect(negotiateLocale("")).toBe("en");
  });
});

describe("translate", () => {
  const messages = {
    hello: "Hi {name}",
    members: { one: "{count} member", other: "{count} members" },
    nested: { deep: "Deep" },
  };
  it("fills placeholders", () => {
    expect(translate("en", messages, "hello", { name: "Asha" })).toBe("Hi Asha");
  });
  it("reads nested keys", () => {
    expect(translate("en", messages, "nested.deep")).toBe("Deep");
  });
  it("picks the plural form from count", () => {
    expect(translate("en", messages, "members", { count: 1 })).toBe("1 member");
    expect(translate("en", messages, "members", { count: 3 })).toBe("3 members");
  });
  it("shows the key when text is missing, never crashes", () => {
    expect(translate("en", messages, "nope.missing")).toBe("nope.missing");
  });
});

// Every language has every piece of text, with the same placeholders.
type Tree = { [k: string]: string | Tree };
function leaves(t: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(t)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.set(key, v);
    else for (const [kk, vv] of leaves(v, key)) out.set(kk, vv);
  }
  return out;
}
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("message catalogs", () => {
  const en = leaves(MESSAGES.en as unknown as Tree);
  for (const locale of LOCALES) {
    it(`${locale} has every key English has, and no extra`, () => {
      const other = leaves(MESSAGES[locale] as unknown as Tree);
      expect([...other.keys()].sort()).toEqual([...en.keys()].sort());
    });
    it(`${locale} keeps each text's placeholders`, () => {
      const other = leaves(MESSAGES[locale] as unknown as Tree);
      for (const [key, text] of en) {
        // Plural forms may drop {count} ("one member" style); compare against the 'other' form instead.
        const ref = key.endsWith(".one") ? en.get(key.replace(/\.one$/, ".other"))! : text;
        const mine = other.get(key)!;
        const expected = placeholders(ref).replace(/(^|,)count(,|$)/, "$1$2").replace(/^,|,$/g, "");
        const actual = placeholders(mine).replace(/(^|,)count(,|$)/, "$1$2").replace(/^,|,$/g, "");
        expect(actual, `${locale}:${key}`).toBe(expected);
      }
    });
    it(`${locale} has no empty text`, () => {
      for (const [key, text] of leaves(MESSAGES[locale] as unknown as Tree)) expect(text.trim(), `${locale}:${key}`).not.toBe("");
    });
  }
});

describe("readSavedLocale (language chosen before the rename to Duesly)", () => {
  const jar = (c: Record<string, string>) => (name: string) => c[name];

  it("reads the current cookie", () => {
    expect(readSavedLocale(jar({ "duesly-locale": "kn" }))).toBe("kn");
  });

  it("falls back to the cookie saved under the old name", () => {
    expect(readSavedLocale(jar({ "lekkaloop-locale": "hi" }))).toBe("hi");
  });

  it("prefers the current cookie over the old one", () => {
    expect(readSavedLocale(jar({ "duesly-locale": "en", "lekkaloop-locale": "hi" }))).toBe("en");
  });

  it("ignores unknown values", () => {
    expect(readSavedLocale(jar({ "lekkaloop-locale": "xx" }))).toBeNull();
  });
});
