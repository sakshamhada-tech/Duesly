import { cache } from "react";
import { cookies, headers } from "next/headers";
import { negotiateLocale, readSavedLocale, type Locale } from "./config";
import { MESSAGES } from "./messages";
import { makeT, type T } from "./translate";

/** The request's language: the saved choice, else the browser's preferred supported language, else English. */
export const getLocale = cache(async (): Promise<Locale> => {
  const jar = await cookies();
  const saved = readSavedLocale((name) => jar.get(name)?.value);
  return saved ?? negotiateLocale((await headers()).get("accept-language"));
});

/** For server components, server actions and metadata: `const { t } = await getT();` */
export const getT = cache(async (): Promise<{ t: T; locale: Locale }> => {
  const locale = await getLocale();
  return { t: makeT(locale, MESSAGES[locale]), locale };
});
