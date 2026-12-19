/**
 * Which number a reminder link opens. Real businesses: the member's. Demos: the visitor's own
 * number once they give it (so they can see a reminder arrive), else none (WhatsApp asks for the
 * chat). A demo's sample-member numbers are never used: they could belong to real people.
 */
export function reminderPhone(
  business: { isDemo: boolean; demoPhoneE164: string | null },
  memberPhone: string | null,
): string | null {
  return business.isDemo ? business.demoPhoneE164 : memberPhone;
}
