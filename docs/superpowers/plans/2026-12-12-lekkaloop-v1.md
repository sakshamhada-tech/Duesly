# LekkaLoop v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A mobile-first, installable web app where Indian membership businesses track plans, members, payments and class attendance, and send one-tap WhatsApp renewal reminders.

**Architecture:** Next.js (App Router, TypeScript) on Vercel talking to Supabase (Postgres + Google Auth + Row Level Security). All business rules (dates, status, renewal, reminders, templates, import) live in a pure TS domain module under `src/domain/`, fully unit-tested. Multi-row writes (renewal, void, attendance, import, erase) run as Postgres functions so they are transactional and audited; RLS isolates businesses.

**Tech Stack:** Next.js 15+, TypeScript (strict), Tailwind CSS, shadcn/ui, Supabase (CLI, Postgres, Auth, pgTAP), Zod, date-fns + @date-fns/tz, libphonenumber-js, Papa Parse, Serwist, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-12-membership-saas-design.md` — read it before any task; section numbers (§) below refer to it.

## Global Constraints

- Node ≥ 20; package manager `npm`. Supabase local stack needs Docker running.
- TypeScript `strict: true`; no `any` in `src/domain/`.
- Money is integer **paise** everywhere (DB and TS); display as `₹1,500` (Indian grouping: `₹1,25,000`).
- Dates are `ISODate` strings `YYYY-MM-DD` = **Asia/Kolkata** calendar dates. "Today" is always `todayIST()`; never `new Date().toISOString().slice(0,10)`.
- Display dates as `15 Dec 2026`.
- Phones stored E.164 (`+919876543210`); default region IN.
- Every table has `business_id uuid not null` and `created_at timestamptz default now()`, and RLS enabled.
- Never trust a client-sent `business_id`; derive it from the session (`getCurrentBusiness()`).
- Supabase service-role key is never imported in client code or exposed via `NEXT_PUBLIC_*`.
- Tap targets ≥ 44px; layouts designed at 360px wide first, sidebar layout at ≥ 1024px.
- Payments are never hard-deleted except by `erase_member`/`delete_business`.
- Copy is plain, warm English. Product name constant `APP_NAME = "LekkaLoop"` in `src/lib/brand.ts` (placeholder name).

## Review Focus

1. **IST midnight boundary** — at 00:30 IST (19:00 UTC previous day) "today", status and Remind today must use the IST date. Pinned in Task 2.
2. **Month-end plan math** — Monthly from 31 Jan 2027 ends 27 Feb 2027; from 29 Feb 2028 Yearly ends 27 Feb 2029; Quarterly from 30 Nov ends 27 Feb (non-leap). Pinned in Task 2.
3. **Messy Indian phone input** — `098765 43210`, `+91-98765-43210`, `91 9876543210`, `9876543210` all → `+919876543210`; `12345`, empty, and landline-looking garbage rejected; duplicates detected after normalisation. Pinned in Tasks 2 and 6.
4. **CSV dates in Indian order** — `05/01/2027` in an import means 5 Jan 2027, never 1 May; `5-1-27`, `2027-01-05` and Excel serial numbers also accepted; ambiguous/invalid → row error. Pinned in Task 6.
5. **Double submit on slow mobile data** — tapping Record payment twice must create one renewal; double-tapping Mark attended must create one attendance. Pinned in Task 8 (idempotency key + unique constraint).

---

## File Structure

```
src/
  domain/                 pure TS, no Next/Supabase imports
    types.ts              shared domain types
    money.ts              paise ⇄ display
    dates.ts              IST today, plan end dates, formatting
    phone.ts              Indian phone normalisation, wa.me number
    status.ts             subscription in effect, member status
    renewal.ts            renewal defaults, class-pack restart
    reminders.ts          triggers, Remind-today selection
    templates.ts          message rendering, WhatsApp URL, amount rule
    businessTemplates.ts  default plans/templates per business type
    importer.ts           CSV/paste parsing, mapping, row validation
  lib/
    brand.ts
    supabase/{server.ts,client.ts,middleware.ts}
  data/                   server-only reads/writes (Supabase calls → domain types)
    business.ts members.ts plans.ts payments.ts attendance.ts reminders.ts imports.ts
  app/
    page.tsx (landing) login/ auth/callback/ privacy/ terms/
    onboarding/
    (app)/layout.tsx  home/ remind/ members/ attendance/ settings/
  components/             UI pieces (AppShell, MemberRow, StatusBadge, …)
supabase/
  migrations/ 0001_schema.sql 0002_rls.sql 0003_functions.sql
  tests/ rls_test.sql functions_test.sql
tests/
  domain/*.test.ts        Vitest
  e2e/*.spec.ts           Playwright (Pixel 7 viewport + Desktop Chrome)
```

**Builder deviation from spec §6/§7 (flag for review):** status is computed **only in TS** (`memberStatus`) from all of a business's members + subscriptions fetched server-side, instead of mirroring it in a SQL view. At beta scale (≤ ~2,000 members per business) this is fast and removes the risk of two diverging implementations. Subscriptions also get an `exhausted_on date` column (set when the last class is used) so "expired on" for class packs needs no attendance scan. Payments get `client_request_id uuid unique` for idempotency.

---

## Milestone 1 — Foundation & domain logic

### Task 1: Project scaffold

**Files:**
- Create: Next.js app at repo root (`npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`), `vitest.config.ts`, `playwright.config.ts`, `src/lib/brand.ts`, `.env.example`, `.gitignore` additions, `tests/domain/smoke.test.ts`, `README.md`
- Run: `npx shadcn@latest init`, `npx supabase init`

**Interfaces:**
- Produces: `npm test` (Vitest, `tests/domain`), `npm run test:e2e` (Playwright, projects `mobile` = Pixel 7, `desktop` = Desktop Chrome), `npm run db:test` (`supabase test db`), `npm run typecheck` (`tsc --noEmit`); `APP_NAME` in `@/lib/brand`.

- [ ] **Step 1:** `git init`, then commit the existing `docs/` folder alone: `git add docs && git commit -m "docs: v1 design and plan"`.
- [ ] **Step 2:** Scaffold Next.js, shadcn, Supabase init; install `zod date-fns @date-fns/tz libphonenumber-js papaparse @supabase/supabase-js @supabase/ssr` and dev `vitest @playwright/test @types/papaparse`.
- [ ] **Step 3:** Write `tests/domain/smoke.test.ts`: `expect(APP_NAME).toBe("LekkaLoop")`. Run `npm test` → FAIL (module missing).
- [ ] **Step 4:** Create `src/lib/brand.ts`; add scripts above; `.env.example` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`.
- [ ] **Step 5:** Run `npm test && npm run typecheck && npm run build` → all pass.
- [ ] **Step 6:** Commit `chore: scaffold Next.js, Supabase, test tooling`.

### Task 2: Domain basics — types, money, dates, phone

**Files:**
- Create: `src/domain/types.ts`, `money.ts`, `dates.ts`, `phone.ts`
- Test: `tests/domain/money.test.ts`, `dates.test.ts`, `phone.test.ts`

**Interfaces:**
- Produces (`types.ts`):
```ts
export type ISODate = string;
export type DurationUnit = 'day' | 'week' | 'month' | 'year';
export type PlanKind = 'time' | 'class_pack';
export type BusinessType = 'gym' | 'library' | 'yoga' | 'dance' | 'other';
export type PaymentMethod = 'cash' | 'upi' | 'bank' | 'other';
export interface Plan { id: string; name: string; kind: PlanKind; pricePaise: number;
  durationValue: number; durationUnit: DurationUnit; classCount: number | null; archivedAt: string | null }
export interface Subscription { id: string; memberId: string; planId: string; planName: string;
  kind: PlanKind; pricePaise: number; classesTotal: number | null; classesUsed: number;
  startDate: ISODate; endDate: ISODate; exhaustedOn: ISODate | null; cancelledAt: string | null; createdAt: string }
export interface Member { id: string; name: string; phoneE164: string | null; notes: string | null;
  joinedOn: ISODate; archivedAt: string | null }
export interface ReminderSettings { remindDaysBefore: number; overdueReminderDays: number[];
  lapseAfterDays: number; lowClassesThreshold: number }
export interface MessageTemplates { expiring: string; overdue: string; lowClasses: string }
export interface Business { id: string; name: string; type: BusinessType; upiId: string | null;
  tier: string; reminders: ReminderSettings; templates: MessageTemplates }
```
- Produces: `formatINR(paise: number): string`, `parseRupeesToPaise(input: string): number | null`; `todayIST(now?: Date): ISODate`, `planEndDate(start: ISODate, value: number, unit: DurationUnit): ISODate`, `addDays(d: ISODate, n: number): ISODate`, `daysBetween(from: ISODate, to: ISODate): number` (to − from), `formatDateIN(d: ISODate): string`; `normalizeIndianPhone(input: string): string | null`, `waNumber(e164: string): string` (digits only, no `+`).

- [ ] **Step 1: Write failing tests** (one `it` per line):
  - `formatINR(150000) === "₹1,500"`, `formatINR(12500000) === "₹1,25,000"`, `formatINR(150050) === "₹1,500.50"`; `parseRupeesToPaise("1,500") === 150000`, `("1500.5") === 150050`, `("abc") === null`, `("-5") === null`.
  - `todayIST(new Date("2026-12-11T19:00:00Z")) === "2026-12-12"`; `todayIST(new Date("2026-12-12T18:29:00Z")) === "2026-12-12"`; `todayIST(new Date("2026-12-12T18:31:00Z")) === "2026-12-13"`.
  - `planEndDate("2026-12-15",1,"month") === "2027-01-14"`; `("2027-01-31",1,"month") === "2027-02-27"`; `("2026-11-30",3,"month") === "2027-02-27"`; `("2028-02-29",1,"year") === "2029-02-27"`; `("2026-12-12",60,"day") === "2027-02-09"`; `("2026-12-12",1,"week") === "2026-12-18"`.
  - `daysBetween("2026-12-12","2026-12-15") === 3`; `formatDateIN("2026-12-05") === "05 Dec 2026"`.
  - `normalizeIndianPhone` returns `"+919876543210"` for `"9876543210"`, `"098765 43210"`, `"+91-98765-43210"`, `"91 9876543210"`; returns `null` for `""`, `"12345"`, `"abcdefghij"`; `waNumber("+919876543210") === "919876543210"`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. `planEndDate` = `addDays(addMonths/Weeks/Days/Years(start, value), -1)` via date-fns on a date parsed as local calendar date (no TZ shift). `todayIST` via `@date-fns/tz` `TZDate(now, "Asia/Kolkata")`. Phone via `parsePhoneNumberFromString(input, "IN")`, require `isValid()` and type MOBILE or FIXED_LINE_OR_MOBILE.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(domain): money, IST dates, phone normalisation`.

### Task 3: Subscription in effect & member status

**Files:**
- Create: `src/domain/status.ts`
- Test: `tests/domain/status.test.ts`

**Interfaces:**
- Consumes: types, `addDays`, `daysBetween` (Task 2).
- Produces:
```ts
export type MemberStatus = 'no_plan' | 'active' | 'due_soon' | 'overdue' | 'lapsed';
export interface StatusResult { status: MemberStatus; inEffect: Subscription | null;
  upcoming: Subscription | null; classesLeft: number | null; lastValidDay: ISODate | null;
  daysToExpiry: number | null; daysSinceExpiry: number | null }
export function classesLeft(s: Subscription): number | null
export function isEnded(s: Subscription, today: ISODate): boolean
export function subscriptionInEffect(subs: Subscription[], today: ISODate): Subscription | null
export function upcomingSubscription(subs: Subscription[], today: ISODate): Subscription | null
export function memberStatus(subs: Subscription[], today: ISODate, r: ReminderSettings): StatusResult
```
Rules (spec §8): ignore cancelled. In effect = among `startDate ≤ today`, the earliest-starting one not ended; if all ended, the one with latest `lastValidDay`. Upcoming = earliest with `startDate > today`. `isEnded` = `today > endDate` or `exhaustedOn !== null`. `lastValidDay` = `exhaustedOn ?? endDate` (whichever is earlier if both). `daysSinceExpiry = daysBetween(lastValidDay, today)` when ended. Status: no subs → `no_plan`; upcoming exists and in-effect missing or ended → `active`; not ended and (`daysBetween(today,endDate) ≤ remindDaysBefore` or `classesLeft ≤ lowClassesThreshold`) → `due_soon`; not ended → `active`; ended and `daysSinceExpiry ≤ lapseAfterDays` → `overdue`; else `lapsed`.

- [ ] **Step 1: Write failing tests** (settings `{3,[0,3,7],7,2}`, today `2026-12-12`):
  - no subs → `no_plan`; only cancelled sub → `no_plan`.
  - time sub ends `2026-12-31` → `active`, `daysToExpiry 19`; ends `2026-12-15` → `due_soon`; ends `2026-12-12` → `due_soon`, `daysToExpiry 0`.
  - ended `2026-12-11` → `overdue`, `daysSinceExpiry 1`; ended `2026-12-05` → `overdue` (7); ended `2026-12-04` → `lapsed`.
  - class pack 10 total, 7 used, ends `2027-01-30` → `active`, `classesLeft 3`; 8 used → `due_soon`; 10 used, `exhaustedOn 2026-12-12` → `overdue`, `daysSinceExpiry 0`.
  - early renewal: A `2026-11-20..2026-12-19` + B `2026-12-20..2027-01-19` → `inEffect.id === A`, `upcoming.id === B`, status `due_soon`.
  - renewed after lapse with future start: A ended `2026-11-01`, B starts `2026-12-20` → status `active`, `upcoming.id === B`.
  - two subs both `startDate ≤ today`, first exhausted, second running → in effect is second.
- [ ] **Step 2:** `npm test -- status` → FAIL.
- [ ] **Step 3:** Implement per rules above.
- [ ] **Step 4:** `npm test -- status` → PASS.
- [ ] **Step 5:** Commit `feat(domain): subscription in effect and member status`.

### Task 4: Renewal defaults & reminder triggers

**Files:**
- Create: `src/domain/renewal.ts`, `src/domain/reminders.ts`
- Test: `tests/domain/renewal.test.ts`, `tests/domain/reminders.test.ts`

**Interfaces:**
- Consumes: Task 2–3 functions.
- Produces:
```ts
// renewal.ts
export function defaultRenewalStart(inEffect: Subscription | null, today: ISODate): ISODate
export function renewalDraft(plan: Plan, start: ISODate): { startDate: ISODate; endDate: ISODate;
  classesTotal: number | null; pricePaise: number }
export type AttendanceTarget = { subscriptionId: string; restart?: { startDate: ISODate; endDate: ISODate } }
  | { blocked: 'no_active_subscription' | 'pack_exhausted' | 'expired' }
export function attendanceTarget(subs: Subscription[], plans: Plan[], today: ISODate): AttendanceTarget
// reminders.ts
export type ReminderTrigger = 'before_expiry' | 'expiry_day' | `overdue_${number}` | 'low_classes';
export type TemplateKey = 'expiring' | 'overdue' | 'lowClasses';
export function dueTrigger(st: StatusResult, r: ReminderSettings, today: ISODate): ReminderTrigger | null
export function templateKeyFor(t: ReminderTrigger, st: StatusResult): TemplateKey
export interface ReminderLogEntry { subscriptionId: string; trigger: ReminderTrigger; sentAt: string }
export function needsReminder(st: StatusResult, r: ReminderSettings, today: ISODate,
  logs: ReminderLogEntry[]): { trigger: ReminderTrigger; templateKey: TemplateKey } | null
```
Rules: `defaultRenewalStart` = `addDays(inEffect.endDate, 1)` if in effect and not ended, else `today`. `attendanceTarget`: in-effect not ended → its id; in-effect exhausted/ended and upcoming class pack exists → upcoming id with `restart` = today..`planEndDate(today, plan.durationValue, plan.durationUnit)` (plan looked up by `planId`; fallback keep dates); none → blocked reason. `dueTrigger`: null if status `lapsed`/`no_plan`/upcoming exists; if ended → latest of `expiry_day` (at `lastValidDay`) and `overdue_N` (at `lastValidDay+N`, N>0) with date ≤ today; else if `today ≥ endDate` → `expiry_day`; else if `today ≥ endDate − remindDaysBefore` → `before_expiry`; else if class pack and `classesLeft ≤ lowClassesThreshold` → `low_classes`; else null. `templateKeyFor`: `overdue_*` or (`expiry_day` and ended) → `overdue`; `low_classes` → `lowClasses`; else `expiring`. `needsReminder`: trigger non-null and no log with same `subscriptionId` + `trigger`.

- [ ] **Step 1: Write failing tests:**
  - `defaultRenewalStart(sub ending 2026-12-19, "2026-12-12") === "2026-12-20"`; ended sub → `"2026-12-12"`; null → today.
  - `renewalDraft(monthly ₹1500, "2026-12-20")` → `{startDate:"2026-12-20", endDate:"2027-01-19", classesTotal:null, pricePaise:150000}`; 10-class 60-day pack → `classesTotal 10`, `endDate "2027-02-17"`.
  - `attendanceTarget`: running pack → its id; exhausted pack + upcoming pack (start `2026-12-25`, plan 60 days) → upcoming id with restart `{ "2026-12-12", "2027-02-09" }`; exhausted with no upcoming → `{blocked:'pack_exhausted'}`; no subs → `{blocked:'no_active_subscription'}`.
  - `dueTrigger` (settings `{3,[0,3,7],7,2}`): ends 2026-12-20 → null; ends 2026-12-15 → `before_expiry`; ends 2026-12-12 → `expiry_day`; ended 2026-12-11 → `expiry_day` (overdue_3 not yet); ended 2026-12-09 → `overdue_3`; ended 2026-12-05 → `overdue_7`; ended 2026-12-04 (lapsed) → null; pack 2 left ends far → `low_classes`; member with upcoming → null.
  - `templateKeyFor('expiry_day', ended)` → `overdue`; `('expiry_day', not ended)` → `expiring`; `('overdue_3')` → `overdue`.
  - `needsReminder` returns null when log `{sameSub, 'before_expiry'}` exists and trigger is `before_expiry`; returns `{trigger:'expiry_day'}` on expiry day even though `before_expiry` was logged (missed-day case: logged before_expiry on 12-09, today 12-12 is expiry → still shows).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5:** Commit `feat(domain): renewal defaults, attendance target, reminder triggers`.

### Task 5: Message templates, WhatsApp URL, business-type presets

**Files:**
- Create: `src/domain/templates.ts`, `src/domain/businessTemplates.ts`
- Test: `tests/domain/templates.test.ts`, `tests/domain/businessTemplates.test.ts`

**Interfaces:**
- Produces:
```ts
export interface TemplateVars { name: string; business: string; plan: string; endDate: ISODate;
  amountPaise: number; upi: string | null; classesLeft: number | null }
export function firstName(full: string): string
export function reminderAmountPaise(plan: Plan | undefined, sub: Subscription): number
export function renderTemplate(tpl: string, v: TemplateVars): string
export function whatsappUrl(e164: string, text: string): string
export const DEFAULT_TEMPLATES: MessageTemplates
export const DEFAULT_REMINDERS: ReminderSettings  // {3,[0,3,7],7,2}
export function presetFor(type: BusinessType): { plans: Omit<Plan,'id'|'archivedAt'>[]; templates: MessageTemplates }
```
Rules: placeholders `{name}{business}{plan}{end_date}{amount}{upi}{classes_left}`; `{amount}` renders `formatINR` without the `₹` symbol (templates carry `₹`); `end_date` via `formatDateIN`. Any line/sentence fragment containing `{upi}` when `upi` is null is removed: the default templates put the UPI clause in its own segment `— UPI: {upi}` and rendering strips the pattern `/\s*[—-]\s*UPI:\s*\{upi\}/` when null. Unknown placeholders are left as-is. `reminderAmountPaise` = plan price if plan exists and not archived, else `sub.pricePaise`. `whatsappUrl` = `https://wa.me/${waNumber(e164)}?text=${encodeURIComponent(text)}`.
Default copy (exact):
  - expiring: `Hi {name}, your {plan} membership at {business} ends on {end_date}. Renew for ₹{amount} — UPI: {upi}. Thank you! 🙏`
  - overdue: `Hi {name}, your {plan} membership at {business} ended on {end_date}. Renew for ₹{amount} to continue — UPI: {upi}. Thank you! 🙏`
  - lowClasses: `Hi {name}, you have {classes_left} classes left in your {plan} at {business}. Renew for ₹{amount} — UPI: {upi}. Thank you! 🙏`
Presets (prices in ₹, editable at onboarding): gym — Monthly 1500 /1 month, Quarterly 4000 /3 months, Half-yearly 7500 /6 months, Yearly 13000 /1 year; library — Monthly seat 800, Quarterly seat 2200; yoga & dance — Monthly 2000, 8-class pack 1800 /8 classes /45 days, 12-class pack 2500 /12 /60 days; other — Monthly 1000.

- [ ] **Step 1: Write failing tests:** `firstName("Priya Sharma") === "Priya"`, `firstName("  ") === ""`; render expiring with upi `fitzone@okaxis` equals `Hi Priya, your Monthly membership at FitZone ends on 15 Dec 2026. Renew for ₹1,500 — UPI: fitzone@okaxis. Thank you! 🙏`; same with `upi:null` equals `... Renew for ₹1,500. Thank you! 🙏`; `whatsappUrl("+919876543210","Hi Priya & co — ₹1,500\nThanks 🙏")` starts with `https://wa.me/919876543210?text=` and `decodeURIComponent` of the query round-trips exactly; `reminderAmountPaise` uses plan price 160000 over snapshot 150000, and snapshot when plan archived/missing; `presetFor("yoga").plans` contains a `class_pack` with `classCount 12`; every preset template renders without leftover `{` for full vars.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(domain): reminder templates, WhatsApp links, business presets`.

### Task 6: Member import parsing & validation

**Files:**
- Create: `src/domain/importer.ts`
- Test: `tests/domain/importer.test.ts`

**Interfaces:**
- Consumes: `normalizeIndianPhone`, `planEndDate`, `addDays`, types.
- Produces:
```ts
export type ImportField = 'name' | 'phone' | 'plan' | 'start_date' | 'end_date' | 'classes_left' | 'ignore';
export function parseTable(text: string): { headers: string[]; rows: string[][] }   // CSV or tab-pasted
export function guessMapping(headers: string[]): ImportField[]
export function parseIndianDate(input: string): ISODate | null
export interface ImportOptions { mapping: ImportField[]; planMap: Record<string, string /*planId*/>;
  defaultPlanId: string | null; plans: Plan[]; existingPhones: Set<string>; today: ISODate }
export interface ImportRowResult { rowIndex: number; ok: boolean; errors: string[];
  member?: { name: string; phoneE164: string };
  subscription?: { planId: string; startDate: ISODate; endDate: ISODate; classesUsed: number } }
export function planImport(rows: string[][], o: ImportOptions): ImportRowResult[]
export const MAX_IMPORT_ROWS = 1000;
```
Rules (spec §11): `parseTable` uses Papa Parse, auto-detects tab vs comma, trims cells, drops empty rows. `guessMapping` matches headers case-insensitively (`name|member`, `phone|mobile|contact|number`, `plan|package`, `start|joined|from`, `end|expiry|valid till|due`, `classes left|sessions left`). `parseIndianDate` accepts `DD/MM/YYYY`, `DD-MM-YYYY`, `DD.MM.YY` (YY → 20YY), `YYYY-MM-DD`, `5 Jan 2027`, Excel serial (number 20000–80000); rejects impossible dates (`31/02/2027`). Row rules: name and valid phone required; duplicate phone vs `existingPhones` or an earlier row → error "Duplicate phone"; plan = `planMap[cell]` or `defaultPlanId`; end date given → subscription with that end, start = given start, else `addDays(subDuration(end, plan), 1)` (date-fns `subMonths/subWeeks/subDays/subYears`), so `planEndDate(start)` equals the imported end; only start + plan → `planEndDate`; neither → member only; `classes_left` given and plan not class pack → error; `classesUsed = classCount − classes_left` (error if out of range). More than `MAX_IMPORT_ROWS` rows → all rows error "Too many rows (max 1000)".

- [ ] **Step 1: Write failing tests:** `parseIndianDate("05/01/2027") === "2027-01-05"`, `("5-1-27") === "2027-01-05"`, `("2027-01-05") === "2027-01-05"`, `("5 Jan 2027") === "2027-01-05"`, `("46392") === "2027-01-05"`, `("31/02/2027") === null`, `("hello") === null`; `parseTable` handles a pasted tab-separated block and quoted CSV commas `"Sharma, Priya"`; `guessMapping(["Name","Mobile No","Expiry"])` → `['name','phone','end_date']`; `planImport`: row with end `15/01/2027`, plan "Monthly" mapped → subscription end `2027-01-15`, start `2026-12-16`; row with phone `98765 43210` when existing has `+919876543210` → error Duplicate phone; two rows with same phone → second errors; row `classes_left 3` on a 12-class pack → `classesUsed 9`; `classes_left` on Monthly → error; missing name → error; no plan and no default → member only.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(domain): member import parsing and validation`.

## Milestone 2 — Database

### Task 7: Schema & Row Level Security

**Files:**
- Create: `supabase/migrations/0001_schema.sql`, `supabase/migrations/0002_rls.sql`, `supabase/tests/rls_test.sql`

**Interfaces:**
- Produces tables (snake_case mirrors domain types): `businesses` (`id, name, type, upi_id, tier default 'beta', remind_days_before int default 3, overdue_reminder_days int[] default '{0,3,7}', lapse_after_days int default 7, low_classes_threshold int default 2, template_expiring text, template_overdue text, template_low_classes text, created_at`), `business_users (business_id, user_id, role default 'owner', primary key(business_id,user_id))` + unique(user_id) for v1, `plans`, `members` (unique `(business_id, phone_e164)`), `subscriptions` (+ `exhausted_on date`, `cancelled_at`, `cancel_reason`), `payments` (+ `client_request_id uuid unique`, `voided_at`, `void_reason`), `attendance` (unique `(member_id, attended_on)`), `reminder_log`, `audit_log` (§7). Check constraints: `price_paise ≥ 0`, `amount_paise > 0`, `class_count > 0` iff `kind='class_pack'`, `end_date ≥ start_date`, `classes_used ≥ 0`.
- Produces SQL helper `public.my_business_id() returns uuid` (security definer, `select business_id from business_users where user_id = auth.uid()`).
- RLS: every table: `using (business_id = my_business_id()) with check (business_id = my_business_id())`; `businesses`: `id = my_business_id()`; `business_users`: select own rows only, no client insert (created by `create_business`); `audit_log`: select + insert only; `payments`: no delete policy.

- [ ] **Step 1: Write `rls_test.sql` (pgTAP) first:** create users A and B with a business each (as postgres), then `set local role authenticated; set local request.jwt.claims = '{"sub":"<A>"}'`: A sees 1 business, 0 of B's members; insert into B's business_id → throws `new row violates row-level security`; update of B's member affects 0 rows; `delete from payments` affects 0 rows; anon role sees 0 rows everywhere.
- [ ] **Step 2:** `npx supabase start && npm run db:test` → FAIL (tables missing).
- [ ] **Step 3:** Write migrations 0001/0002.
- [ ] **Step 4:** `npx supabase db reset && npm run db:test` → PASS.
- [ ] **Step 5:** Commit `feat(db): schema and row level security`.

### Task 8: Transactional Postgres functions

**Files:**
- Create: `supabase/migrations/0003_functions.sql`, `supabase/tests/functions_test.sql`

**Interfaces:**
- Consumes: Task 7 schema. All functions `security invoker` (RLS applies) except `create_business` and `delete_business` (`security definer`, keyed on `auth.uid()`). Each writes `audit_log` for payment/subscription/member changes.
- Produces (called via `supabase.rpc`):
  - `create_business(p_name text, p_type text, p_upi_id text, p_plans jsonb, p_templates jsonb) returns uuid` — errors if caller already has a business.
  - `renew_membership(p_member_id uuid, p_plan_id uuid, p_start_date date, p_end_date date, p_amount_paise int, p_method text, p_paid_on date, p_note text, p_client_request_id uuid) returns jsonb {subscription_id, payment_id}` — snapshots plan; if `p_client_request_id` already exists returns the existing ids.
  - `record_payment_only(p_subscription_id uuid, p_amount_paise int, p_method text, p_paid_on date, p_note text, p_client_request_id uuid) returns uuid`.
  - `void_payment(p_payment_id uuid, p_reason text, p_cancel_subscription boolean) returns void`.
  - `edit_subscription(p_subscription_id uuid, p_plan_id uuid, p_start_date date, p_end_date date, p_classes_used int) returns void` — re-snapshots when plan changes; recomputes `exhausted_on` (null if classes left > 0).
  - `cancel_subscription(p_subscription_id uuid, p_reason text) returns void`.
  - `mark_attended(p_member_id uuid, p_subscription_id uuid, p_attended_on date, p_restart_start date, p_restart_end date) returns uuid` — inserts attendance (unique violation → returns existing id, no increment), applies restart dates if given, increments `classes_used` on class packs, sets `exhausted_on = p_attended_on` when it reaches `classes_total`.
  - `undo_attendance(p_attendance_id uuid, p_today date) returns void` — only if `(created_at at time zone 'Asia/Kolkata')::date = p_today`; decrements and clears `exhausted_on`.
  - `import_members(p_rows jsonb) returns jsonb {created int, skipped int}` — rows shaped like `ImportRowResult` with `ok=true`; skips phone conflicts (`on conflict do nothing`).
  - `erase_member(p_member_id uuid) returns void` — per spec §8 erasure.
  - `delete_business() returns void` — deletes everything for caller's business, then `business_users` row.

- [ ] **Step 1: Write `functions_test.sql`:** renew twice with the same `client_request_id` → 1 subscription, 1 payment; void with cancel → subscription `cancelled_at` set and 2 audit rows; mark_attended twice same day → `classes_used` +1 only; 10th class sets `exhausted_on`; undo clears it; undo with a different `p_today` throws; `edit_subscription` writes audit `before/after`; `erase_member` leaves payment rows with name "Erased member" member and null phone, deletes attendance; user B calling `void_payment` on A's payment → no rows changed / raises; `create_business` twice for same user → raises.
- [ ] **Step 2:** `npm run db:test` → FAIL. **Step 3:** implement. **Step 4:** `npx supabase db reset && npm run db:test` → PASS.
- [ ] **Step 5:** Run `npx supabase gen types typescript --local > src/lib/supabase/database.types.ts`; commit `feat(db): transactional functions with audit log`.

## Milestone 3 — App

### Task 9: Auth, app shell, onboarding

**Files:**
- Create: `src/lib/supabase/{server.ts,client.ts,middleware.ts}`, `middleware.ts`, `src/app/login/page.tsx`, `src/app/auth/callback/route.ts`, `src/data/business.ts`, `src/app/onboarding/{page.tsx,actions.ts}`, `src/app/(app)/layout.tsx`, `src/components/AppShell.tsx`, `tests/e2e/helpers/auth.ts`, `tests/e2e/onboarding.spec.ts`

**Interfaces:**
- Produces: `createServerSupabase(): SupabaseClient<Database>`; `getCurrentBusiness(): Promise<Business | null>` (maps row → domain `Business`); `requireBusiness(): Promise<Business>` (redirects to `/onboarding` or `/login`); routes `/login`, `/auth/callback`, `/onboarding`, `(app)` group guarded. `AppShell` renders bottom tabs **Home · Members · Attendance · Settings** + FAB (Add member / Record payment) under 1024px, left sidebar at ≥1024px.
- E2E auth helper: signs in a seeded test user via Supabase email+password **on the local stack only** (enable email provider in `supabase/config.toml` for local; production uses Google only). Test credentials live in `supabase/seed.sql` and `.env.test.example`.

- [ ] **Step 1: Write `onboarding.spec.ts`** (mobile project): fresh user → lands on `/onboarding`; enters "FitZone", picks Gym; sees 4 preset plans with prices; changes Monthly to 1600; enters UPI `fitzone@okaxis`; skips members → lands on `/home` with business name in header; reload stays on `/home`; logged-out visit to `/home` → `/login`.
- [ ] **Step 2:** `npm run test:e2e -- onboarding` → FAIL.
- [ ] **Step 3:** Implement Google OAuth (`signInWithOAuth({provider:'google', options:{redirectTo: SITE_URL + '/auth/callback'}})`), session middleware per `@supabase/ssr` docs, onboarding multi-step form (client state; one Server Action `completeOnboarding(input)` validated by Zod → `create_business` RPC). Step 4 (add members) links to import (Task 14) and is skippable.
- [ ] **Step 4:** run → PASS; also `npm test && npm run typecheck`.
- [ ] **Step 5:** Commit `feat: auth, app shell and onboarding`.

### Task 10: Plans settings & members (list, add/edit/archive, detail)

**Files:**
- Create: `src/data/plans.ts`, `src/data/members.ts`, `src/app/(app)/settings/plans/{page.tsx,actions.ts}`, `src/app/(app)/members/{page.tsx,new/page.tsx,[id]/page.tsx,[id]/edit/page.tsx,actions.ts}`, `src/components/{StatusBadge.tsx,MemberRow.tsx,MemberStatusCard.tsx}`, `tests/e2e/members.spec.ts`

**Interfaces:**
- Consumes: `requireBusiness`, `memberStatus`, `todayIST`, `normalizeIndianPhone`, `formatINR`, `formatDateIN`.
- Produces: `listPlans(includeArchived?: boolean): Promise<Plan[]>`; `listMembersWithStatus(): Promise<Array<{ member: Member; status: StatusResult }>>` (one query for members + non-cancelled subscriptions, grouped in TS); `getMemberDetail(id): Promise<{ member; status; subscriptions; payments; attendance; audit } | null>`. Server Actions: `savePlan`, `archivePlan`, `createMember`, `updateMember`, `archiveMember`. Members page supports `?status=overdue|due_soon|active|lapsed|no_plan` and `?q=` (name or phone digits), sorted by urgency (overdue, due_soon by days, active, lapsed, no_plan). Row text: name, plan name, `ends 15 Dec` or `3 classes left`, badge.
- `StatusBadge` labels: Active, Due soon, Overdue, Lapsed, No plan, Renewed (when `upcoming` present).

- [ ] **Step 1: Write `members.spec.ts`:** create plan "10-class pack" (class pack, ₹2,500, 10 classes, 60 days); add member "Priya Sharma" `98765 43210` → detail page shows "No plan"; adding a second member with `+91 98765-43210` shows "A member with this phone already exists"; search "priya" and "43210" both find her; status filter chip "No plan" shows her; archive → hidden from list. Desktop project: members list renders as a table with columns Name, Phone, Plan, Ends, Status.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: plans settings and member management`.

### Task 11: Record payment, renewals, corrections

**Files:**
- Create: `src/data/payments.ts`, `src/app/(app)/members/[id]/pay/{page.tsx,actions.ts}`, `src/components/{PaymentForm.tsx,HistoryList.tsx,VoidPaymentDialog.tsx,EditSubscriptionDialog.tsx}`, `tests/e2e/payments.spec.ts`

**Interfaces:**
- Consumes: `defaultRenewalStart`, `renewalDraft`, `planEndDate`, `parseRupeesToPaise`, RPCs `renew_membership`, `record_payment_only`, `void_payment`, `edit_subscription`, `cancel_subscription`.
- Produces Server Actions: `renewMembership({memberId, planId, startDate, amountPaise, method, paidOn, note, clientRequestId})` (computes `endDate` with `planEndDate` server-side), `recordPaymentOnly`, `voidPayment({paymentId, reason, cancelSubscription})`, `editSubscription`, `cancelSubscription`. `PaymentForm` generates `clientRequestId = crypto.randomUUID()` once per form mount and disables submit while pending. Form fields per spec §8, defaults from domain functions; a "Payment only — no renewal" toggle. Member detail History shows subscriptions, payments (voided struck through with reason) and "edited on …" audit lines.
- Home's "Collected this month" will read `sumPaymentsThisMonth(): Promise<{ paise: number; count: number }>` from `src/data/payments.ts` (non-voided, `paid_on` in current IST month) — implement here.

- [ ] **Step 1: Write `payments.spec.ts`:** from Priya's page → Record payment → Monthly preselected, amount ₹1,600, start today → save → status Active, "ends <today+1 month−1>"; record again immediately (renew early) → start defaults to day after current end, badge "Renewed"; **double-click Save** on a fresh form with throttled network (`page.route` delay 1s) → exactly one new payment in History; void the latest payment with "also cancel" → that period disappears from status and History shows "Voided"; edit subscription end date → History shows "edited".
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: record payments, renewals, voids and edits`.

### Task 12: Attendance

**Files:**
- Create: `src/data/attendance.ts`, `src/app/(app)/attendance/{page.tsx,actions.ts}`, `src/components/{MarkAttendedButton.tsx,AttendanceChecklist.tsx}`, `tests/e2e/attendance.spec.ts`

**Interfaces:**
- Consumes: `attendanceTarget`, `todayIST`, RPCs `mark_attended`, `undo_attendance`.
- Produces Server Actions `markAttended({memberId, attendedOn})` → `{ ok: true; classesLeft: number | null } | { ok: false; reason: 'no_active_subscription' | 'pack_exhausted' | 'expired' }` and `undoAttendance({attendanceId})`. Attendance page: date picker (default today), search, checklist of non-archived members whose status is not `no_plan`/`lapsed`, class-pack members first, already-marked shown ticked (tap again = undo, same day only). Blocked result shows a sheet "Pack used up — Renew now?" linking to the pay page.

- [ ] **Step 1: Write `attendance.spec.ts`:** member on 10-class pack → tap Mark attended → "9 classes left"; tap again same day → still 9 (already marked, shows ticked); undo → 10; with 2 left after marking → status badge "Due soon"; exhaust pack → next tap shows "Pack used up — Renew now?".
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: attendance marking`.

### Task 13: Home dashboard & Remind today

**Files:**
- Create: `src/data/reminders.ts`, `src/app/(app)/home/page.tsx`, `src/app/(app)/remind/{page.tsx,actions.ts}`, `src/components/{RemindRow.tsx,SendReminderButton.tsx}`, `tests/e2e/remind.spec.ts`

**Interfaces:**
- Consumes: `listMembersWithStatus`, `needsReminder`, `templateKeyFor`, `renderTemplate`, `reminderAmountPaise`, `firstName`, `whatsappUrl`, `sumPaymentsThisMonth`.
- Produces: `getRemindToday(): Promise<Array<{ member; status; trigger; templateKey; message: string; url: string }>>` (excludes archived, no phone, lapsed, upcoming); Server Action `logReminder({memberId, subscriptionId, trigger})`. `SendReminderButton` calls `logReminder` then `window.location.href = url` (opens WhatsApp; must be a direct user gesture — on desktop open in new tab). Member detail also gets "WhatsApp" (opens reminder with the best template, logs only if a trigger is due) and "Call" (`tel:`). Home: "Remind today N ›" card, counts Overdue / Due soon / Active / Lapsed linking to filtered members, "Collected this month ₹X (N payments)".

- [ ] **Step 1: Write `remind.spec.ts`:** seed via UI or SQL fixture: member ending in 2 days, member ended 3 days ago, member ended 20 days ago, member with upcoming renewal → Remind today lists exactly the first two with reasons "Ends in 2 days" / "Overdue 3 days"; the Send link `href` equals the expected `wa.me` URL with rendered text (assert decoded text contains "₹1,600" and "fitzone@okaxis"); after Send (intercept navigation) the row shows "Sent" and reloading removes it; Home shows "Remind today 1" after one send and correct month collection total.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: home dashboard and Remind today`.

### Task 14: Member import (CSV, paste, contacts)

**Files:**
- Create: `src/data/imports.ts`, `src/app/(app)/settings/import/{page.tsx,actions.ts}`, `src/components/import/{SourceStep.tsx,MapColumnsStep.tsx,MapPlansStep.tsx,PreviewStep.tsx}`, `tests/e2e/import.spec.ts`, `tests/e2e/fixtures/members.csv`

**Interfaces:**
- Consumes: `parseTable`, `guessMapping`, `planImport`, `MAX_IMPORT_ROWS`, RPC `import_members`.
- Produces: 4-step import wizard (Source → Map columns → Map plans → Preview & import). Sources: file upload (`.csv`), paste textarea, "Pick from contacts" using `navigator.contacts.select(['name','tel'], {multiple:true})` shown only when `'contacts' in navigator`. Parsing/validation runs client-side for instant preview; Server Action `commitImport(rows: ImportRowResult[])` re-runs `planImport` server-side with fresh `existingPhones` before calling RPC (never trust client results). Result screen: "Imported 212 members · 4 skipped" with downloadable error rows CSV. Onboarding step 4 links here with `?from=onboarding` (finishing returns to `/home`).

- [ ] **Step 1: Write `import.spec.ts`** with fixture of 6 rows (good DD/MM row, good paste-style row, duplicate phone, bad phone, `31/02/2027`, classes-left on pack): upload → mapping auto-guessed → map "Monthly" and "12 class" values → preview shows 3 ok / 3 errors with messages → import → members list contains the 3 with correct "ends" dates; paste-text path imports one row too.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: bulk member import`.

### Task 15: Settings, privacy, data export/erase, landing page

**Files:**
- Create: `src/app/(app)/settings/{page.tsx,business/page.tsx,reminders/page.tsx,templates/page.tsx,export/route.ts,actions.ts}`, `src/app/(app)/members/[id]/erase/actions.ts` (or dialog on detail), `src/app/page.tsx`, `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, `tests/e2e/settings.spec.ts`

**Interfaces:**
- Consumes: `renderTemplate` (live preview with a sample member), RPCs `erase_member`, `delete_business`.
- Produces: Settings index list (Business & UPI, Plans, Reminder rules, Message templates, Import members, Export data, Delete account, Sign out). Reminder rules form (Zod: `remindDaysBefore` 0–30, `overdueReminderDays` comma list of 0–60, `lapseAfterDays` 1–90, `lowClassesThreshold` 0–20). Templates editor with live preview and "Reset to default". `GET /settings/export` returns a zip (use `jszip`) of members.csv, subscriptions.csv, payments.csv, attendance.csv for the caller's business. Erase member: dialog requiring typing the member's name. Delete account: requires typing business name → `delete_business` → sign out → `/`. Landing page `/`: one-screen pitch ("Never miss a renewal again"), 3 benefit lines, "Continue with Google" button, links to privacy/terms; logged-in users redirect to `/home`. Privacy page states what data is stored (business + member name/phone/payments), that LekkaLoop processes it on the owner's behalf, export/erase/delete options, and a contact email placeholder `privacy@lekkaloop.example`.

- [ ] **Step 1: Write `settings.spec.ts`:** change template → preview updates → Remind today message uses new text; set `remindDaysBefore` 5 → member ending in 5 days now appears; invalid `lapseAfterDays 0` shows error; export downloads a zip whose members.csv contains "Priya Sharma"; erase member → list shows "Erased member", collection total unchanged; delete account → redirected to `/`, signing in again lands on `/onboarding`.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: settings, export, erase and landing page`.

### Task 16: PWA install, responsive polish, deploy readiness

**Files:**
- Create/Modify: `src/app/manifest.ts`, `src/app/sw.ts` (Serwist), `next.config.ts`, `public/icons/*` (192, 512, maskable), `tests/e2e/pwa.spec.ts`, `tests/e2e/responsive.spec.ts`, `README.md` (setup, env, Supabase + Google OAuth + Vercel deploy steps)

**Interfaces:**
- Produces: manifest (`name: "LekkaLoop"`, `display: "standalone"`, `start_url: "/home"`, theme colour), service worker caching only the app shell/static assets (no API/data caching, no offline writes); an offline fallback page "You're offline — connect to save changes".

- [ ] **Step 1: Write tests:** `pwa.spec.ts` — `/manifest.webmanifest` returns JSON with `display "standalone"` and a 512 icon; service worker registers on `/home`. `responsive.spec.ts` — on mobile project every page in (app) has no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`) and all buttons ≥ 44px tall; on desktop sidebar visible and bottom tabs hidden.
- [ ] **Step 2:** FAIL. **Step 3:** implement; fix any layout failures found. **Step 4:** full suite: `npm test && npm run db:test && npm run test:e2e && npm run build` → all PASS. Lighthouse mobile on `/home` (local prod build): Performance ≥ 85, Accessibility ≥ 95 — record scores in README.
- [ ] **Step 5:** Commit `feat: PWA install and responsive polish`.

---

## Spec coverage map

§2 goals → Tasks 9–16 · §3 IST/₹/phones/DPDP → 2, 15 · §6 architecture/RLS → 7–9 · §7 data model/audit → 7, 8 · §8 expiry/status/renewal/corrections/erasure/attendance → 2–4, 8, 11, 12, 15 · §9 reminders/templates/`{amount}` → 4, 5, 13, 15 · §10 screens → 9–15 · §11 onboarding/import/plan mapping → 5, 6, 9, 14 · §12 security/export/delete → 7, 8, 15.

**Outside this plan (needs the founder, not code):** create the Supabase project and Google OAuth client, buy a domain, deploy to Vercel, write the real privacy contact email.
