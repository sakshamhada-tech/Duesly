import type { Locale } from "../config";
import type { Shape } from "./types";
import en from "./en";
import hi from "./hi";
import kn from "./kn";

export type Messages = Shape<typeof en>;
export const MESSAGES: Record<Locale, Messages> = { en, hi, kn };
