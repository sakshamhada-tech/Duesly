# Membership Renewal SaaS — v1 Design

*Date: 2026-12-12 · Status: draft for approval · Working name: **LekkaLoop** (placeholder, my call — rename freely)*

## 1. Intent

Small Indian businesses that sell memberships — gyms, libraries/reading rooms, yoga tutors, dance tutors — track who has paid and who is due in registers, Excel sheets and memory. Renewals slip, owners chase members awkwardly, and money is lost.

LekkaLoop gives the owner one place, on their phone first, to see **who is due, who is overdue, and to remind them in one tap over WhatsApp**. It does not move money; members keep paying by cash/UPI as today.

**Why now / success:** the founder will cold-message many small businesses with a link. Success for v1 = an owner who taps that link signs up, imports their members, and sends their first reminder **within minutes, unaided**, and keeps using it weekly.

## 2. Goals, non-goals, anti-goals

**Goals (v1)**
- Mobile-first web app that also works well on a laptop; installable to the Android home screen.
- Self-serve signup (Google), business-type templates, bulk member import.
- Two plan kinds: time-based and class packs.
- Record payments (outside the app) → renews the membership.
- Mark attendance (decrements class packs).
- Daily "Remind today" list; owner sends pre-filled WhatsApp messages from their own number.
- Strict per-business data isolation.

**Non-goals (v1)** — deliberately deferred; data model should not block them
- Collecting payments in-app (payment links, UPI autopay).
- Automatic WhatsApp sending via Business API (future paid add-on).
- Member login / member portal.
- Staff accounts / roles beyond a single owner.
- Billing owners (free beta; a `tier` field exists).
- Partial payments / outstanding-dues tracking, GST invoices, multi-branch, offline writes, Hindi UI.

**Anti-goals** — failures even if it "works"
- One business can ever see another business's data.
- Onboarding needs a call or a tutorial to get going.
- Members get spammed (same reminder repeatedly) or a wrong person/amount in a message.
- Payment history is silently lost or edited without trace.

## 3. Constraints

- India: ₹ amounts, `DD MMM YYYY` dates, +91 default phone, all date logic in **Asia/Kolkata**.
- Low-end Android phones on mobile data: fast first load, small JS, large tap targets (≥44px).
- Zero/near-zero running cost during beta (free tiers).
- Members' phone numbers are personal data (India DPDP Act 2023): privacy policy page, owner can export and delete their data.

## 4. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A ✅ chosen** | Next.js PWA + Supabase (Postgres, Auth, RLS) on Vercel | One codebase for phone + laptop; link-to-app in one tap (best for cold outreach); no Play Store at first; limited offline. |
| B | React Native/Expo app + separate backend | Most native feel, Play Store presence; separate web build for laptop, store reviews, "install an app" kills outreach conversion, ~2× build. |
| C | Flutter + Firebase | Good mobile UI; Firestore fits relational data (members ↔ plans ↔ payments ↔ attendance) and date-range queries poorly. |

Picked A in conversation for outreach conversion and single codebase. A Play Store listing later can wrap the same PWA (TWA) with no rewrite.

## 5. Decisions made with the founder

- Track-and-remind only; no money through the app.
- Launch market: India.
- Reminders: owner-sent WhatsApp via one-tap `wa.me` links (free, from owner's own number). Designed so automatic API sending can be added later.
- Plans: time-based **and** class packs (to appeal to the widest set of businesses in outreach).
- Pricing: free beta; no billing code.
- Architecture: Approach A.

## 6. Architecture

```
 Phone / laptop browser (PWA, installable)
        │  HTTPS
        ▼
 Next.js (App Router, TypeScript) on Vercel
   - Server Components for reads
   - Server Actions for writes (Zod-validated)
   - Domain module (pure TS): dates, status, renewal, reminders, templates
        │  supabase-js (user's session → RLS applies)
        ▼
 Supabase
   - Auth: Google OAuth
   - Postgres: all tables carry business_id; Row Level Security on every table
   - SQL view: member_current_status (computed with IST "today")
```

**Stack (my calls):** Next.js + TypeScript, Tailwind CSS + shadcn/ui components, Supabase (Postgres/Auth/RLS) with migrations in the repo via Supabase CLI, Zod, date-fns + date-fns-tz, libphonenumber-js, Papa Parse (CSV), Serwist for the PWA service worker (install + app-shell caching only). Tests: Vitest (domain logic), Playwright on a mobile viewport (key flows), SQL tests for RLS isolation.

**Key principle:** all business rules (expiry calculation, status, reminder triggers, message rendering) live in one pure, heavily unit-tested domain module. The DB view mirrors the status rule for list filtering; both are tested against the same cases.

## 7. Data model

All ids are UUIDs; all tables have `business_id` and `created_at`; money is integer **paise**; dates are Postgres `date` (IST calendar dates, no time).

- **businesses** — `name`, `type` (gym | library | yoga | dance | other), `upi_id?`, `tier` (default `'beta'`), reminder settings: `remind_days_before` (3), `overdue_reminder_days` (int[] default `{0,3,7}`), `lapse_after_days` (7), `low_classes_threshold` (2), message templates (3, see §9).
- **business_users** — `business_id`, `user_id` (auth.users), `role` (`'owner'` only in v1). RLS is written against this table so staff roles can be added later. One business per user in v1.
- **plans** — `name`, `kind` (time | class_pack), `price_paise`, `duration_value` + `duration_unit` (day | week | month | year) — for class packs this is the validity; `class_count?` (class packs only), `archived_at?`.
- **members** — `name`, `phone_e164`, `notes?`, `joined_on`, `archived_at?`. Phone unique per business (import dedupe key).
- **subscriptions** — one row per membership period. `member_id`, `plan_id` (always set; see import §11), **snapshot** of `plan_name`, `kind`, `price_paise`, `classes_total?`; `start_date`, `end_date`; `classes_used` (maintained from attendance); `cancelled_at?`, `cancel_reason?`. A renewal creates a new row; history is the list of rows. Cancelled subscriptions are ignored by status, attendance and reminders.
- **payments** — `member_id`, `subscription_id`, `amount_paise`, `method` (cash | upi | bank | other), `paid_on`, `note?`, `voided_at?`, `void_reason?`. Never hard-deleted (except member erasure, §8).
- **audit_log** — `actor_user_id`, `entity` (payment | subscription | member), `entity_id`, `action` (create | edit | void | cancel | erase), `before` jsonb, `after` jsonb, `at`. Written in the same transaction as every change to payments and subscriptions. Shown in member History as "edited/voided on …".
- **attendance** — `member_id`, `subscription_id?`, `attended_on`. Unique (member, date) to prevent double taps. Undo = delete the row (same day only).
- **reminder_log** — `member_id`, `subscription_id`, `trigger` (before_expiry | expiry_day | overdue_N | low_classes), `sent_at`. Records that the owner tapped Send (we cannot confirm WhatsApp delivery).

## 8. Business rules

**Expiry calculation**
- Time plan: `end_date = start_date + duration − 1 day` (calendar-aware: Monthly from 15 Dec → ends 14 Jan; from 31 Jan → ends 27/28 Feb using date-fns `addMonths`, then −1 day).
- Class pack: same validity calculation; also ends when `classes_used ≥ classes_total`.

**Subscription in effect** (drives status, attendance, classes left and reminders) = among non-cancelled subscriptions with `start_date ≤ today`, the earliest one that is not yet ended (by date or by classes); if all have ended, the most recently ended one. Any non-cancelled subscription with `start_date > today` is the member's **upcoming** subscription (shown as "Renewed — starts 15 Jan"; a member with an upcoming renewal never appears in Remind today).

*Class pack used up before its end date while an upcoming pack exists:* the next Mark attended applies to the upcoming pack and moves its `start_date` to that day (recomputing `end_date`), so validity starts when the member actually starts using it.

**Status** (computed with today in IST):
| Status | Rule |
|---|---|
| No plan | member has no subscription |
| Active | today ≤ end_date and (time plan or classes left > threshold) and not "Due soon" |
| Due soon | active, and (end_date − today ≤ `remind_days_before` or classes left ≤ `low_classes_threshold`) |
| Overdue | expired (today > end_date or classes left = 0) and days since expiry ≤ `lapse_after_days` |
| Lapsed | expired more than `lapse_after_days` ago |
| Upcoming | start_date > today (renewed early, not started) — treat as Active for display |

"Expired on" date for a class pack that ran out = date of the attendance that used the last class.

**Renewal (Record payment)**
- Owner picks member → plan (defaults to current plan) → amount (defaults to plan price, editable) → method → paid on (default today) → start date.
- Start date default: if current subscription not yet expired → day after its `end_date` (no lost days); if expired → today. Editable (backdating allowed).
- Creates a new subscription + payment in one transaction.
- Class-pack leftover classes do **not** carry over by default (my call; possible future setting).
- Recording a payment against an existing subscription without renewing (e.g. paid late for the current period) is supported via "Payment only — no renewal".

**Corrections (my call):**
- Payments are **not edited**: the owner voids (with optional reason) and re-records. Voiding a payment that created a renewal asks: *"Also cancel the membership period it created?"* (default yes) — both happen in one transaction.
- Subscriptions can be **edited** (plan, start/end date, classes used) and **cancelled**; every edit is audited (before/after). Changing the plan re-snapshots name/kind/price/classes.
- Attendance: same-day undo only.

**Member erasure (my call, DPDP):** Archive is the normal "remove". A separate **Erase member** (typed confirmation) anonymises: name → "Erased member", phone and notes cleared, attendance and reminder logs deleted; payment amounts/dates/methods are kept (anonymous) so the owner's collection totals stay correct. Whole-account deletion still removes everything.

**Attendance:** tapping Mark attended creates an attendance row tied to the current subscription and increments `classes_used`. Allowed for time plans too (just a record). Blocked with a warning if class pack is exhausted/expired (owner can still record it with "Renew now" prompt).

## 9. Reminders

**Trigger points** per current subscription: `before_expiry` (end_date − `remind_days_before`), `expiry_day`, `overdue_N` for each N in `overdue_reminder_days` (N > 0), and `low_classes` (classes left first ≤ threshold).

**"Remind today" list:** a member appears if the most recent trigger point that is ≤ today has **no** reminder_log entry on/after that trigger date. This means a missed day doesn't lose anyone, and nobody appears twice for the same trigger. Lapsed members never appear (they're in the Lapsed filter for manual win-back).

**Sending:** tap Send → app logs the reminder and opens `https://wa.me/<phone without +>?text=<urlencoded message>` (opens WhatsApp app on phone, WhatsApp Web/Desktop on laptop). Owner can also send from any member's page at any time ("Send reminder" with template choice).

**Templates** (editable in Settings, one per reason): *Expiring soon*, *Expired / overdue*, *Classes running low*. Variables: `{name}` (first name), `{business}`, `{plan}`, `{end_date}`, `{amount}`, `{upi}`, `{classes_left}`. Defaults are English, warm and short, e.g.:

> Hi {name}, your {plan} membership at {business} ends on {end_date}. Renew for ₹{amount} — UPI: {upi}. Thank you! 🙏

`{amount}` (my call) = the **plan's current price** if the plan is not archived; otherwise the subscription's snapshot price. (Renewals default to the current price too, so message and Record payment agree.) If `{upi}` is empty, the UPI fragment is dropped cleanly. Preview shown before saving a template.

## 10. Screens & navigation

Mobile: bottom tab bar — **Home · Members · Attendance · Settings**, plus a floating **+** (Add member / Record payment). Laptop (≥1024px): left sidebar, same sections; Members becomes a sortable table with more columns. Same routes, responsive layout.

```
┌──────────────────────────┐
│ FitZone           Dec 12 │
│ ┌──────────────────────┐ │
│ │ Remind today      8 ›│ │  ← primary card, opens send list
│ └──────────────────────┘ │
│  Overdue 5   Due soon 11 │
│  Active 142  Lapsed 23   │
│  Collected this month    │
│  ₹84,500 (61 payments)   │
├──────────────────────────┤
│ Home Members Attend. ⚙   │
└──────────────────────────┘
```

- **Home:** counts above; each count opens Members filtered.
- **Remind today:** list rows `Name · reason · plan · [Send]`; sent rows tick off.
- **Members:** search (name/phone), status filter chips, row shows name, plan, "ends 15 Dec" / "3 classes left", status badge.
- **Member detail:** status card; big buttons **Record payment**, **Mark attended** (class packs), **WhatsApp**, **Call**; tabs: History (subscriptions + payments), Attendance; edit/archive.
- **Attendance:** today's date (changeable); searchable checklist of active members (class-pack members first) to tick off a batch class.
- **Settings:** Business profile & UPI, Plans, Reminder rules, Message templates, Import members, Export data (CSV), Delete account, Sign out.

## 11. Onboarding (target < 2 minutes to value)

1. Landing page (public, also the outreach link target) → **Continue with Google**.
2. Business name + type → type template pre-fills plans and templates (e.g. Gym: Monthly/Quarterly/Half-yearly/Yearly; Yoga/Dance: Monthly + 8- and 12-class packs; Library: Monthly/Quarterly seat).
3. Review plans (edit prices) → UPI ID (optional, skippable).
4. Add members: **Upload CSV/Excel-exported CSV**, **Paste** rows, **Pick from contacts** (Contact Picker API — Android Chrome only; hidden where unsupported), or **Add one**. Skippable.
5. Home.

**Import details:** columns mapped by the owner (name, phone required; plan, start date, end date, classes left optional). If end date given → create a current subscription ending then (start computed backwards if missing); if only plan + start → compute end. **Plan mapping (my call):** after column mapping, the owner maps each distinct value in the plan column to one of their plans (or "create new plan"), and picks one **default plan** for rows with no plan value — so every imported subscription has a real `plan_id`. "Classes left" sets `classes_used = plan.class_count − classes_left` (only allowed when the mapped plan is a class pack; error otherwise). Rows with neither end date nor plan+start date are imported as members with no plan. Preview with per-row errors (bad phone, unknown plan, duplicate) before commit; duplicates by phone are skipped. Up to ~1,000 rows.

## 12. Security & privacy

- RLS on every table: a row is visible/writable only if `business_id` is in the caller's `business_users`. Tested with SQL tests using two businesses.
- Server Actions re-validate all input with Zod; never trust client-provided `business_id` (derive from session).
- Service-role key never shipped to the browser.
- Privacy policy + terms pages; Export all data (CSV zip); Delete account removes the business and all its rows.

## 13. Left to the builder

- Exact component library usage, colours, iconography (keep it clean, high-contrast, large tap targets).
- Folder structure, migration naming, test layout.
- Whether `classes_used` is a maintained column (trigger) or computed via count — either is fine if status stays correct.
- Error/empty states copy (warm, plain English).
- Analytics: a lightweight, privacy-friendly event count of signups/imports/reminders sent is welcome but optional.
