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
