/** Languages the app is translated into. English is the source; the others mirror its keys. */
export const LOCALES = ["en", "hi", "kn"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie holding the chosen language (set by the language picker; read on the server). */
export const LOCALE_COOKIE = "duesly-locale";

/** The same cookie from before the app was renamed (LekkaLoop → Duesly), still read so nobody loses their choice. */
const LEGACY_LOCALE_COOKIE = "lekkaloop-locale";

/** Each language's name in its own script, as shown in the picker. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", hi: "हिन्दी", kn: "ಕನ್ನಡ" };

/** BCP 47 tag for dates and numbers: Indian English/Hindi/Kannada. */
export const INTL_LOCALE: Record<Locale, string> = { en: "en-IN", hi: "hi-IN", kn: "kn-IN" };

export function parseLocale(value: string | null | undefined): Locale | null {
  return (LOCALES as readonly string[]).includes(value ?? "") ? (value as Locale) : null;
}

/** The language saved in the cookies, under the current name or else the old one; null if none. */
export function readSavedLocale(get: (name: string) => string | undefined): Locale | null {
  return parseLocale(get(LOCALE_COOKIE)) ?? parseLocale(get(LEGACY_LOCALE_COOKIE));
}

/** The first supported language in an Accept-Language header, by preference order; else English. */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  const ranked = (acceptLanguage ?? "")
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q.slice(2)) || 0 : 1, i };
    })
    .filter((x) => x.lang)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  for (const { lang } of ranked) {
    const found = parseLocale(lang);
    if (found) return found;
  }
  return DEFAULT_LOCALE;
}
