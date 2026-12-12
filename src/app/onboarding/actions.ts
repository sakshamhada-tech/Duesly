"use server";

import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { presetFor } from "@/domain/businessTemplates";

const planSchema = z.object({
  name: z.string().trim().min(1).max(60),
  kind: z.enum(["time", "class_pack"]),
  pricePaise: z.number().int().min(0).max(100_000_000),
  durationValue: z.number().int().min(1).max(3650),
  durationUnit: z.enum(["day", "week", "month", "year"]),
  classCount: z.number().int().min(1).max(1000).nullable(),
});

const inputSchema = z.object({
  name: z.string().trim().min(1, "Please enter your business name").max(100),
  type: z.enum(["gym", "library", "yoga", "dance", "other"]),
  upiId: z.string().max(100).nullable().optional(),
  plans: z.array(planSchema).min(1).max(20),
});

export type OnboardingInput = z.input<typeof inputSchema>;
export type OnboardingResult = { ok: true } | { ok: false; error: string };

export async function completeOnboarding(input: OnboardingInput): Promise<OnboardingResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the details and try again." };
  }
  const { name, type, plans, upiId } = parsed.data;

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { expiring, overdue, lowClasses } = presetFor(type).templates;
  const { error } = await supabase.rpc("create_business", {
    p_name: name,
    p_type: type,
    // Generated type says string, but the function accepts null (blank UPI -> null).
    p_upi_id: (upiId?.trim() || null) as string,
    p_plans: plans,
    // Always the preset's templates for the type (never omit keys).
    p_templates: { expiring, overdue, lowClasses },
  });
  // A double submit or a second tab: the business already exists, so carry on as if this call created it.
  if (error?.message.includes("user already has a business")) return { ok: true };
  if (error) return { ok: false, error: "We could not set up your business. Please try again." };
  return { ok: true };
}
