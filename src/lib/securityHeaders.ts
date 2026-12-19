/** CSP for /sw.js: it only runs its own script and fetches from this site. */
export const SW_CSP = "default-src 'none'; script-src 'self'; connect-src 'self'";

/** Browser security headers for every response (the page CSP is set per request in src/proxy.ts). */
export const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" }, // no framing: clickjacking
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites (e.g. WhatsApp) see only our origin, never a member's page address.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Other sites can't load our pages, scripts or images into theirs.
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  // Cross-origin resources load without cookies unless they opt in (credentialless, not
  // require-corp, so Cloudflare's CAPTCHA frame still works).
  { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];
