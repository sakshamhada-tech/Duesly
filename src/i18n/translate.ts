import { INTL_LOCALE, type Locale } from "./config";

export type Vars = Record<string, string | number>;
type Tree = { [k: string]: string | Tree };

const plurals = new Map<Locale, Intl.PluralRules>();
function pluralCategory(locale: Locale, count: number): string {
  let rules = plurals.get(locale);
  if (!rules) plurals.set(locale, (rules = new Intl.PluralRules(INTL_LOCALE[locale])));
  return rules.select(count);
}

/**
 * Look up `key` (dot path) and fill `{placeholders}` from `vars`.
 * A value of `{ one, other }` is a plural: picked by `vars.count`.
 * Missing text shows the key itself, so a gap is visible but never crashes a page.
 */
export function translate(locale: Locale, messages: object, key: string, vars?: Vars): string {
  let node: string | Tree | undefined = messages as Tree;
  for (const part of key.split(".")) node = typeof node === "object" ? node[part] : undefined;
  if (node && typeof node === "object" && typeof node.other === "string") {
    const count = Number(vars?.count ?? 0);
    const form = node[pluralCategory(locale, count)];
    node = typeof form === "string" ? form : node.other;
  }
  if (typeof node !== "string") return key;
  if (!vars) return node;
  return node.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

/** A translate function bound to one language. */
export type T = (key: string, vars?: Vars) => string;
export function makeT(locale: Locale, messages: object): T {
  return (key, vars) => translate(locale, messages, key, vars);
}
