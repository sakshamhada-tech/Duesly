"use server";

import { getCurrentBusiness } from "@/data/business";

/** The business the signed-in user has now (null when signed out or none). Lets stale tabs notice a switch. */
export async function currentAccountId(): Promise<string | null> {
  return (await getCurrentBusiness())?.id ?? null;
}
