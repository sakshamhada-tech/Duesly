# Renewly

Mobile-first membership renewal tracker. Next.js + Supabase.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in Supabase values
npm run dev
```

## Scripts

- `npm test` unit tests (Vitest)
- `npm run test:e2e` Playwright
- `npm run db:test` pgTAP (needs Docker + `npx supabase start`)
- `npm run typecheck`

## Auth

- **Production** sign-in is Google only. **Local** auth keeps email + password enabled solely for e2e tests: `supabase/seed.sql` creates the test user (credentials in `.env.test.example`), and `/login` shows a "Dev sign in" form only when `NODE_ENV !== 'production'`.
- Local URLs are aligned on `http://localhost:3000` (`NEXT_PUBLIC_SITE_URL`, `site_url`, and the `/auth/callback` redirect URL in `supabase/config.jsonc`). Always browse the app at `localhost`, not `127.0.0.1`.
- Google provider is configured in `supabase/config.jsonc` reading `SUPABASE_AUTH_GOOGLE_CLIENT_ID` / `SUPABASE_AUTH_GOOGLE_SECRET`, but `enabled: false` locally (no credentials).
- Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (values from `npx supabase status`) and `NEXT_PUBLIC_SITE_URL` in `.env.local`.
- Production auth: in the hosted Supabase dashboard disable the Email provider (Authentication → Providers → Email) so only Google sign-in works.
