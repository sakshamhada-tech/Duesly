# Duesly security audit

Audit of the app against `docs/security/checklist.md`. Update this file whenever a feature
changes what applies.

- **Last audit:** 2026-12-12, branch `security-hardening`, against the code, the local stack and
  the live project (Vercel `lekka-loop.vercel.app`, Supabase `zpuhsbomkpumwhmlafxr`, read-only).
- **Scope of the app today:** Google sign-in only; one owner per business; members, plans,
  payments, attendance, WhatsApp reminders as owner-tapped `wa.me` links; CSV import (parsed in
  the browser, re-validated on the server); ZIP-of-CSV export. No file storage, no payments
  gateway, no staff accounts, no AI, no background jobs, no outbound email or SMS.

Legend: ✅ protected · 🔧 fixed in this audit · 👤 needs an account-settings action by the owner ·
⏳ not applicable until the named feature ships (re-audit then).

## Summary of fixes in this audit

| # | Fix | Where |
|---|---|---|
| 1 | Content Security Policy with a fresh nonce per request; only the app's own scripts run | `src/proxy.ts`, `src/lib/csp.ts`, `src/app/layout.tsx` |
| 2 | Clickjacking (`X-Frame-Options: DENY`, `frame-ancestors 'none'`), `nosniff`, referrer policy, permissions policy (no camera/mic/location), COOP, HSTS; `X-Powered-By` removed | `next.config.ts` |
| 3 | Session cookies are HttpOnly (page scripts cannot read or steal them), Secure in production, SameSite=Lax | `src/lib/supabase/env.ts`, `server.ts`, `middleware.ts` |
| 4 | Payments, subscriptions, attendance and the audit log can only be written through the app's database functions. Before, an owner could edit or un-void a payment through the raw Supabase API with no audit entry | migration `0006` |
| 5 | Audit entries can no longer be forged by calling `write_audit` directly | migration `0006` |
| 6 | Table privileges cut to what the app uses (no client deletes, append-only history, `business_users` read-only) | migration `0006` |
| 7 | Per-business limits: 10,000 members, 200 plans | migration `0006` |
| 8 | Deleting an account now also deletes the Google sign-in record (email, name); privacy page updated | migration `0006`, `src/app/privacy/page.tsx` |
| 9 | Public config values are cleaned of invisible copy-paste characters | `src/lib/supabase/env.ts` |
| 10 | Tests: database tests for refused direct writes, refused audit forging, quotas and full account deletion; browser tests for headers, CSP nonce and HttpOnly cookies; CSP unit tests | `supabase/tests/*`, `tests/e2e/signin.spec.ts`, `tests/domain/security.test.ts` |

## Owner actions (👤), most important first

1. **Apply migration 0006 to the live database:** `npx supabase db push --remote`, then merge and deploy.
2. **Turn on two-factor sign-in** on every account that controls Duesly: GitHub, Vercel,
   Supabase, Google Cloud (and the Google account itself). These are the "administrator" accounts.
3. **Google Cloud → OAuth consent screen:** publish the app (out of "Testing").
4. **Vercel → Settings → Deployment Protection:** keep "Vercel Authentication" on for Preview
   deployments, so branch previews (which use the live database) are not public.
5. **Vercel → Firewall:** add a rate-limit rule (e.g. 300 requests/minute per IP) for basic abuse
   protection. The app has no rate limiter of its own; Supabase rate-limits sign-ins.
6. **Backups:** the free Supabase plan has no restorable backups. Until upgrading to Pro (daily
   backups), download Settings → Export data weekly and keep it somewhere private. Do a test
   restore before real customers depend on it.
7. **Local development:** `.env.local` currently points at the live project. Point it back at the
   local stack (`.env.local.backup`) so development never touches real customer data.
8. **Supabase → Authentication:** keep only Google enabled (verified: email, phone and anonymous
   sign-in are off) and keep refresh-token rotation on (the default).

## Category by category

### 1. Secrets and credential exposure — ✅
- No secret is in the code, the browser bundle or git history (history scanned: only the
  public, well-known local demo key used by tests). `.env*` files are ignored and were never committed.
- The app uses only the public anon key. The service-role key and database password are not in
  the app, Vercel or the repo. Google's client secret lives only in Supabase.
- Error messages shown to users are generic; the sign-in log line holds error codes, never tokens.
- 🔧 Config values are stripped of invisible characters.
- 👤 Rotation: if a key ever leaks, rotate it in Supabase (API keys) or Google Cloud (OAuth
  client secret), update Vercel, redeploy.

### 2. Broken authentication — ✅
- Google sign-in is handled by Supabase Auth (maintained provider; it verifies Google's ID
  token, issuer, audience and expiry). PKCE and OAuth `state` protect the flow.
- Every server page and action re-checks the user with `getUser()` (validated with Supabase),
  never a client-supplied flag. Redirect after sign-in only allows same-site paths.
- Only Google is enabled on the live project; the email/password form exists only in
  development builds (`devSignIn` refuses in production).
- Sign-out revokes the session server-side and clears cookies. Access tokens expire after 1 hour.
- Password recovery and account enumeration do not apply (no passwords).
- 👤 Administrator MFA: see owner action 2.

### 3. Broken authorisation — ✅
- Every table has row-level security keyed to the signed-in owner's business; anon has no
  table or function access (verified live).
- Every server action validates IDs and re-reads the record through RLS before acting; database
  functions re-check ownership. Composite foreign keys make cross-business references impossible.
- Roles are not user-supplied; `tier` and `business_users` cannot be changed by clients.
- 🔧 Excess table privileges removed; money and history writes only through functions.
- ⏳ Staff accounts / former employees: re-audit when staff roles are added.

### 4. Multi-tenant data leakage — ✅
- Isolation is enforced in the database (RLS + composite FKs), not only in app code; tested
  (`supabase/tests/rls_test.sql`: business A cannot read, write, move or reference B's data).
- Export reads through RLS, so it only ever contains the caller's business.
- No shared caches: all app pages are `private, no-store`; the service worker caches no page data.
- No file storage, real-time subscriptions or background jobs exist yet. ⏳ Re-audit when added.

### 5. Database security — ✅ / 🔧
- RLS on all 9 tables (verified live); constraints on every money and date field; FKs everywhere.
- Functions use `set search_path = ''`; security-definer ones check the caller's business.
- No views, no storage buckets (verified live). Migrations are reviewed SQL in git.
- 🔧 Least-privilege grants, trusted-write guard, quotas (migration 0006).
- 👤 Backups and restore test: owner action 6. Production data is not used in development
  once owner action 7 is done.

### 6. Injection — ✅
- SQL: all queries go through the Supabase client or parameterised SQL functions; no string-built SQL.
- CSV/spreadsheet: exported cells starting with `=`, `@`, tab, CR, or a non-numeric `+`/`-`
  are prefixed with `'` (`src/domain/csv.ts`, tested).
- Header injection: the only dynamic header is the export filename, built from a date.
- Log injection: the one log line is JSON-encoded.
- No shell, templates rendered as HTML, LDAP, XPath or AI. ⏳ Prompt injection: voice assistant.

### 7. Cross-site scripting — ✅ / 🔧
- React escapes all member names, notes and templates; there is no `dangerouslySetInnerHTML`,
  Markdown or rich text. WhatsApp links are built with `encodeURIComponent` to a fixed host.
- No third-party scripts.
- 🔧 Nonce-based CSP. Note: `style-src` allows inline styles (needed by UI components; styles
  cannot run code).

### 8. Sessions and cookies — 🔧
- 🔧 HttpOnly, Secure (production), SameSite=Lax session cookies.
- Sessions are rotated on sign-in and refresh (Supabase refresh-token rotation); sign-out
  revokes the session; tokens never appear in URLs (the one-time sign-in code is exchanged
  immediately; tokens in a `#` fragment are removed from the address bar).
- Deleting an account deletes the user and all their sessions.
- Typed-name confirmation guards destructive actions (erase member, delete account).

### 9. API security — ✅
- Every server action and the export route require a signed-in owner and validate input with
  zod (lengths, ranges, UUIDs, enums). Updates whitelist fields (no mass assignment). Server
  derives prices and end dates from the plan; the client never supplies them.
- Lists are paged; import is capped (rows, columns, cell size); 🔧 per-business quotas.
- No webhooks, server-side URL fetching or deserialisation of untrusted formats.
- 👤 Rate limiting: owner action 5.

### 10. Browser and HTTP — 🔧
- CSRF: Server Actions are POST-only with Next's origin check; cookies are SameSite=Lax; CSP
  `form-action 'self'`.
- 🔧 Clickjacking, `nosniff`, referrer policy, permissions policy, COOP, HSTS, CSP.
- No CORS is opened. Open redirects blocked in the sign-in callback. External windows open with
  `noopener`. App pages are never cached by shared caches.

### 11. Vercel and deployment — ✅ / 👤
- Only public `NEXT_PUBLIC_` values are configured (no secrets to leak to previews). Source maps
  are not served (verified: 403). Production errors show a generic page, no stack traces.
- No cron jobs or extra serverless functions; no CI with secrets.
- 👤 Preview deployment protection (owner action 4). Preview and production share the
  database because previews only come from the owner's own branches; revisit before accepting
  outside contributors.

### 12. Business logic — ✅
- Double taps cannot double-record: every payment carries a client request ID, enforced unique
  and serialised in the database. Renewal + payment happen in one transaction.
- Dates are IST calendar dates; month-end and class-pack expiry are unit-tested.
- Prices come from the plan on the server; amounts are validated (₹0 < amount ≤ limit).
- Voids, edits, cancellations, erasures are written to the audit log; 🔧 the log can no longer
  be bypassed or forged.
- Archived members are excluded from active counts; reminders are logged once per trigger.
- ⏳ Trials and paid subscriptions to Duesly itself: none yet (free beta).

### 13. Payment gateway — ⏳
No money moves through Duesly. Re-audit before charging the ₹299 subscription: verify
gateway signatures and webhooks server-side, idempotent webhook handling, never trust the client.

### 14. File uploads and storage — ✅ / ⏳
- Import reads the CSV in the browser; the server re-validates every cell and never trusts the
  browser's parse (caps on rows, columns, cell length). No files are stored.
- ⏳ Member photos, invoices, Excel: re-audit (type sniffing, size limits, private buckets,
  signed URLs that expire).

### 15. Supply chain — ✅
- Lockfile committed; `npm audit`: 0 known vulnerabilities (2026-12-12). Every dependency is a
  well-known maintained package (checked `cn`: published by the shadcn team).
- No GitHub Actions or automated updates yet. Next.js 16.5 and React 19 are current.
- Rule: never add a package an AI suggests without checking its npm page, publisher and downloads.

### 16. Denial of service and cost — ✅ / 👤
- Sign-up needs a Google account; Supabase rate-limits auth. 🔧 Per-business quotas.
- WhatsApp messages are sent by the owner's own phone (no per-message cost). No email, SMS or AI.
- Free plans cap spend: Vercel Hobby and Supabase Free cannot bill. 👤 Before upgrading, set
  spend limits and billing alerts. 👤 Rate limit: owner action 5.

### 17. Privacy — ✅ / 🔧
- Only what the product needs: member name, phone, notes, plans, payments, attendance.
- No analytics or third-party trackers. Logs hold no member data.
- Erase member removes personal data (including from the audit log); export covers everything.
- 🔧 Account deletion now removes the sign-in record too.
- Member pages use random IDs in URLs (no names or phones). Referrer policy hides them from other sites.
- 👤 Never paste real customer data into AI tools or support screenshots.

### 18. Mobile and PWA — ✅
- The service worker caches only static app files and the offline page, never member data or
  page HTML (`public/sw.js`); a new version replaces the old cache.
- No offline writes (no offline sync to go wrong); no notifications; no camera, mic or location
  (🔧 now denied by Permissions-Policy).
- After sign-out, app pages require a new sign-in and nothing private is cached.

### 19. Logging, monitoring, recovery — ✅ / 👤
- Audit log of payments, subscriptions, voids, cancellations and erasures (who and when).
- Sign-in failures are logged (Vercel logs) and Supabase keeps auth logs.
- Rollback: Vercel → Deployments → Promote a previous production deployment.
- 👤 Backups (owner action 6). 👤 Incident steps: (1) rotate any exposed key; (2) check Supabase
  auth logs and `audit_log` for what changed and which businesses; (3) roll back the deployment
  or restore data; (4) tell affected owners.

### 20. AI — ⏳
No AI features yet. Re-audit before the voice assistant: it must act only through the same
server actions (never direct DB access), confirm every money action, and never share data across businesses.

### 21. Vibe-coding practices — ✅
- Changes go through branches and pull requests with tests (unit, database, browser).
- Tests cover refusals, not only success (cross-business access, forged writes, quotas).
- No security control was weakened to fix an error; the coding agent has no production
  write access without the owner's go-ahead (live database checks in this audit were read-only).
- This checklist + audit are the shared reference; keep them in step with the code.

## Addendum 2026-12-19: demo gym (anonymous sign-in)

"Try a demo, no sign-in" signs the visitor in with a Supabase anonymous account and seeds a
private sample gym for them (migration `20261219000008_demo_business.sql`, tests in
`supabase/tests/demo_test.sql`, `tests/e2e/demo.spec.ts`).

- **Isolation (1, 3):** each visitor gets their own business behind the same RLS as real owners;
  two visitors never see each other's data (DB test).
- **No demo-to-real path (1, 12):** `create_business` refuses anonymous callers, `/onboarding`
  sends them back to sign-in, and `businesses.is_demo` is not in the client update grant.
- **Real owners can't touch demo functions (12):** `create_demo_business` / `reset_demo_business`
  require an anonymous caller (JWT claim and `auth.users.is_anonymous`); reset only ever deletes a
  business flagged `is_demo`.
- **Abuse and cost (16):** at most 500 live demos (`P0001` past that, shown as "demo is busy");
  a demo holds at most 200 members and 20 plans, and 2000 each of payments, subscriptions,
  attendance, reminder log and audit rows (migration `20261219000009_demo_limits.sql`); a reset is
  refused within 30 seconds of the last one; demos and anonymous sign-ins older than 24 hours,
  and orphaned demos, are deleted whenever a new demo starts. Sign-in starts in the browser so
  Supabase's per-IP anonymous limit counts each visitor, not the server. 👤 Before pitching: turn on
  CAPTCHA (Turnstile) in Supabase → Authentication → Attack Protection, and keep "manual linking"
  off (a demo visitor linking Google would own a demo gym that is deleted after 24 hours).
- **Session cookies (2):** the browser-started session is re-saved from the server right away so
  its cookie is HttpOnly like every other session.
- **No contact with real people (17):** demo members use dummy numbers; in a demo, WhatsApp links
  carry no number (`https://wa.me/?text=…`) and the Call button is hidden.
- **Ending the demo:** "Start for real" deletes the sample gym and the anonymous sign-in record.
  A visitor whose gym is gone but whose anonymous sign-in remains is signed out by `/demo/expired`
  and shown sign-in (no redirect loop).

## 2026-12-19: demo sending to the visitor's own WhatsApp

- `businesses.demo_phone_e164` exists only on demo businesses (check constraint: `is_demo` and `+91[6-9]` plus 9 digits). Clients can't write it directly (column update refused, tested). The only way to set it is `set_demo_phone`. That function runs with extra rights, its `search_path` is empty, and it calls `require_demo_caller()`, which accepts only anonymous users and checks both the JWT and `auth.users`. It also re-checks the number format (22023). It is granted to authenticated users only, not anon.
- The server action checks again that the caller is anonymous, limits the input length, and normalises it with libphonenumber before calling the function.
- Reminder links in a demo open the visitor's own number, or no number at all. The sample members' numbers are still never used (`reminderPhone`, unit tested). Nothing is sent automatically: the visitor's own WhatsApp opens with the text ready, as in a real account.
- Reset keeps the number. When the 24-hour clean-up deletes the demo, the number goes with it.

## 2026-12-19: abnormal-use audit (several tabs, devices and accounts at once)

Each case was tested; a test that failed first proves each fix.

**Fixed**
- **A stale tab wrote into whichever account was signed in now.** If gym A was open in one tab and the owner (or our team, entering members for several gyms) signed in to gym B in another tab, A's tab would:
  - add members, or Quick add/import them, into B, putting A's members' names and phone numbers in B;
  - overwrite B's Business & UPI, including the business name and the UPI ID payments go to;
  - overwrite B's templates and reminder rules, or create plans in B;
  - delete B's account when the two gyms had the same name.

  The fix: every page now carries the account it was opened for (the `_account` form field, from `AccountProvider`). `requireSameBusiness` refuses the write when that account isn't the one signed in now. This covers createMember, commitImport, saveBusiness, saveReminderRules, saveTemplates, savePlan and deleteAccount. Actions that name an existing row (payments, attendance, edits, erase, archive) were already safe: RLS hides another account's rows, so those writes fail. `tests/e2e/accountSwitch.spec.ts`.
- **A tab coming back into view keeps showing the old account.** `AccountProvider` now asks the server which account is signed in whenever the tab becomes visible again, and reloads if it changed or the user signed out.
- **Simultaneous "Reset demo" presses all passed the 30-second limit** and left demos without an owner. Migration 0011 takes a per-visitor transaction lock before the global demo lock, always in that order so they can't deadlock. `tests/e2e/concurrency.spec.ts`.
- **Send all's saved progress is now kept per account**, not just per tab and day.

**Checked, already safe**
- **One business per user:** `business_users.user_id` is unique, so simultaneous onboarding or demo starts can't create two businesses.
- **Member and plan limits, and demo row caps:** each takes a transaction lock before counting.
- **Payments:** a double submit is stopped by `client_request_id` (unique, with a lock).
- **Voids, edits, cancellations and attendance undo:** each locks the row with `FOR UPDATE`.
- **Attendance:** unique per member per day.
- **Members:** unique per business and phone, so an import run twice in two tabs can't duplicate them.
- **Deleting the account** removes the sign-in record, so every other device is signed out at its next request (tested).
- **Demo actions in a tab that has since signed in for real:** refused, because they need an anonymous caller.

**Not security, left as is**
- Two devices sending the same reminder at once can log it twice.
- Recording the same cash payment from two different forms creates two payments. These are separate submissions, and the owner can void one.
## 2026-12-19: scanner findings (Observatory / SSL Labs style)

**Fixed in the app**
1. **The style-src CSP rule is locked down.** Production is `style-src 'self' 'nonce-…'`, with no `'unsafe-inline'`, `data:` or broad sources. Next.js puts the nonce on the styles it injects. The app no longer renders any `style="…"` attribute: avatars, chart bars, the theme switch, the sign-in grid and the hold-to-delete fill all use classes now, and `tests/e2e/csp.spec.ts` guards this. Development keeps `'unsafe-inline'` because the dev server injects styles while you edit. `form-action 'self'` was already set.
2. **SRI is on** (`experimental.sri`, sha384). It covers the script tags Next.js hashes; currently 6 of the 11 on /login, and the rest are chunks Next's experimental Turbopack support doesn't hash yet. Cloudflare's Turnstile script is not hashed, because Cloudflare changes it in place and says not to pin it. Every other script is same-origin.
3. **`Cross-Origin-Embedder-Policy: credentialless`.** I didn't use `require-corp`: under it, Cloudflare's CAPTCHA frame would need opt-in headers we don't control. A production build was checked: the demo opened through the CAPTCHA with no blocked resources.
4. **`Cross-Origin-Resource-Policy: same-origin`** on every response.

**Vercel's TLS layer, which this app can't configure** (`*.vercel.app` certificate and edge)
5. **The `no-sni.vercel-infra.com` certificate** is Vercel's fallback for clients that don't send SNI, only very old browsers. Every real browser sends SNI and gets the valid `*.vercel.app` certificate (checked on both edge addresses). This goes away only with our own domain, and only on Vercel's side.
6. **Handshake failures on IE 11 (Windows 7, 8.1 and Phone 8.1) and Safari 6–8** are expected. Vercel accepts only modern TLS 1.2/1.3 ciphers, and those browsers lack them. Re-enabling them would mean weaker encryption for everyone; these browsers are 10+ years old and get no security updates.
7. **Session resumption** is a speed feature, not a security control. TLS 1.3 resumption is handled by Vercel's edge.
8. **HSTS per address:** both addresses `getduesly.vercel.app` resolves to (64.29.17.131 and 216.198.79.131) return `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (checked one by one). A scanner reporting otherwise was most likely seeing the no-SNI fallback in item 5, or an address no longer in use.

## 2026-12-19: default-src 'none', and why scanners see no cookies

- **The page CSP now starts with `default-src 'none'`**, so anything not named is blocked. The explicit rules are: script (nonce + `strict-dynamic` + Turnstile), style (`'self'` + nonce), img (`'self' data: blob:`), font, connect (`'self'` + Supabase), frame (Turnstile), worker, manifest, `base-uri`, `form-action`, `frame-ancestors 'none'`, `object-src 'none'`. Production has no `'unsafe-inline'` or `'unsafe-eval'`. `/sw.js` gets `default-src 'none'; script-src 'self'; connect-src 'self'`. A production build was checked: no blocked resources, and the demo opened through the CAPTCHA.
- **No cookies on public pages is deliberate.** Duesly runs no analytics, ads or tracking. The only cookie is the sign-in session (`sb-<project>-auth-token`), set only after sign-in or "Try a demo". It is `HttpOnly` (page scripts can't read it, so an XSS can't steal it), `Secure`, and `SameSite=Lax`. A scanner that fetches `/` or `/login` without signing in therefore sees none. Because there are no non-essential cookies, no cookie banner is needed.
## 2026-12-19: recorded agreement to the Terms and Privacy Policy

- **Table:** `public.terms_acceptances(user_id, version, accepted_at)`, migration 0012. RLS lets each user read only their own rows. Clients have no insert, update or delete grant. Rows are added only by `accept_terms(version)`, which runs with extra rights, uses an empty `search_path`, records only for `auth.uid()`, and checks the version format. Rows are deleted with the sign-in record.
- **Sign-in:** the Terms box starts unticked, and Google and "Try a demo" stay disabled until it is ticked.
  - Google's return can't carry the tick, so it travels in a 10-minute HttpOnly, SameSite=Lax cookie scoped to `/auth/callback`. The callback records it and then deletes the cookie.
  - The demo records the tick right after its session is secured.
- **Enforcement on the server:** the app layout and onboarding send anyone without a record for the current `TERMS_VERSION` to `/agree`.
  - This catches existing accounts, version changes, and any client that skips the box.
  - The `/agree` action checks the checkbox on the server and continues only to same-site paths (`safeNextPath`, unit-tested against `//`, `\` and absolute URLs).
- **Legal back links** accept only the known `from` values (`settings`, `agree`); anything else goes to `/`.
- **Backups** (`.github/workflows/backup.yml`): daily `supabase db dump` (roles, schema, plus data for `public` and `auth`), AES-256 encrypted with `gpg` before upload.
  - The connection string and passphrase are repository secrets, never in the repo or logs.
  - `permissions: contents: read`.
  - Third-party actions are pinned to commit SHAs.
  - Artifacts expire after 30 days, which matches the Privacy Policy.
  - The repository is public, which is why the backups are encrypted.
  - A restore drill passed (`docs/operations/backups.md`).
- **Support contact:** Settings has a "Help and support" email link. The Refund and Cancellation Policy is at `/refunds`.
