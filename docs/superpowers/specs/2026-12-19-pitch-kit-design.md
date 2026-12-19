# Pitch kit: demo gym, quick add, leaflet — short design

*2026-12-19 · approved direction from the owner; this doc records it before building.*

## Why

Door-to-door pitching to local gyms starts in two days. An owner should see value in the first
minute (their overdue members, a one-tap WhatsApp reminder) and face no effort to switch from a
paper register or Excel. Pitch offer: "Give us your register, we'll enter it for you, free."

## Goals

1. **Demo gym** anyone can open from the sign-in page, on the salesperson's phone or the owner's.
2. **Quick add**: entering an existing register is ~10 seconds per member, for the owner or for us.
3. **Leaflet**: a printable A5 handout to leave behind.

Non-goals: payments by card, `.xlsx` upload, a separate marketing website, staff accounts.
Anti-goals: a demo that leaks into or changes anyone's real data; a demo that needs a password
in the app; anything that risks the live app two days before pitching.

## Approaches considered

- **Demo:** (A, picked) a private throwaway guest account per visitor, filled with a sample gym,
  using the real screens. (B) one shared demo login: visitors change it for each other, and a
  password would live in the app. (C) a separate fake copy of the screens: far too much to build.
- **Quick add:** (A, picked) a grid page that saves through the existing bulk import function,
  reusing its rules and audit trail. (B) "Save and add another" on the current form: small gain.
- **Leaflet:** (A, picked) a standalone printable page exported to PDF, outside the app.

## Design

### Demo gym
- Sign-in page gets a second button, **"Try a demo, no sign-in"**. It signs in as a Supabase
  *anonymous* user and calls a new database function `create_demo_business()`.
- `create_demo_business()` (security definer, callable only when the caller's token says
  `is_anonymous`): creates "FitZone Gym (demo)" with 3 plans (Monthly ₹1,500, Quarterly ₹4,000,
  10-class pack ₹2,000) and ~40 members with Indian names and dummy numbers in a reserved
  range, dated relative to today: ~6 overdue, ~8 due this week, ~4 lapsed, the rest active, with
  this month's payments so "Collected this month" isn't ₹0, and a few attendance marks.
- A slim banner on every screen in a demo: "This is a demo with sample members", with two actions:
  **"Reset demo"** (after a confirm, puts the sample gym back exactly as it started, so the next
  owner sees a fresh demo) and **"Start for real →"** (signs out to the sign-in page).
- Reset is a database function `reset_demo_business()` (anonymous callers only): it deletes the
  caller's demo business and creates it again with the same seed, dated relative to today.
- Clean-up without a scheduler: each new demo deletes demo businesses (and their anonymous
  sign-in records) older than 24 hours. Demos count against the existing per-business quotas.
- Sending a reminder opens WhatsApp normally; the sample numbers are dummies, so nothing reaches
  a real person. Recording payments etc. works and only changes that visitor's copy.

### Quick add
- New page **Members → Quick add** (also linked from the empty members list): a grid of rows with
  Name, Phone, Plan (dropdown), Last paid on (date). Enter moves to the next field; a new row
  appears automatically. Each row shows its problem inline (bad phone, duplicate phone).
- End date = last paid date + the plan's length; class packs start with 0 classes used.
- "Save N members" sends every valid row through the existing `import_members` function in one go.
- Translated into Hindi and Kannada like the rest of the app.

### Leaflet
- A5 portrait, print-ready HTML in `design/leaflet/`, exported to PDF. Midnight & Saffron, Duesly
  logo, headline, three benefits, the free-setup offer, the price **₹199/month, first month
  free** (one plan for everyone, no tiers), salesperson's phone, and a QR code
  to the sign-in page (current address until duesly.in is live).

## Owner to supply / manual
- Price: ₹199/month, first month free, single plan (decided). Contact phone number: placeholder
  until given.
- In Supabase: Authentication → Sign In / Providers → turn on **Anonymous sign-ins** (required
  for the demo). Enabling CAPTCHA later is recommended if demos get abused.

## Left to the builder
Exact sample names and spread, grid styling, banner wording in Hindi/Kannada, leaflet layout.
