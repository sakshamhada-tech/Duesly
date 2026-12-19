/** Cloudflare Turnstile site key (public). Unset: the demo button signs in without a CAPTCHA. */
export const TURNSTILE_SITE_KEY: string | null = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;
