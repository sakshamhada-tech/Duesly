/**
 * Content Security Policy for every page, following the Next.js nonce guide
 * (node_modules/next/dist/docs/app/guides/content-security-policy.md). Only scripts carrying the
 * per-request nonce (and scripts they load) run, so injected markup cannot execute JavaScript.
 */
export function buildCsp(nonce: string, opts: { dev: boolean; supabaseUrl: string }): string {
  const connect = ["'self'", opts.supabaseUrl, ...(opts.dev ? ["ws:"] : [])].filter(Boolean);
  // Cloudflare Turnstile (the demo button's CAPTCHA) loads a script and shows its check in a frame.
  const turnstile = "https://challenges.cloudflare.com";
  const directives = [
    "default-src 'self'",
    // 'unsafe-eval' only in development: React uses eval there for debugging, never in production.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${turnstile}${opts.dev ? " 'unsafe-eval'" : ""}`,
    `frame-src ${turnstile}`,
    // Inline style attributes are used by UI components; styles cannot run code.
    // No 'unsafe-inline' in production: Next.js puts the nonce on the styles it injects, and the app
    // renders no style="" attributes (tests/e2e/csp.spec.ts). The dev server injects styles while editing.
    `style-src 'self' ${opts.dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connect.join(" ")}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(opts.dev ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}

/** A fresh, unguessable nonce for one response. */
export function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}
