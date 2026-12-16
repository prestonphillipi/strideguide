# StrideGuide

**StrideGuide** is a personalized, rule-based running assistant. Runners save a profile, a shoe rotation and planned runs. StrideGuide then recommends:

- **Shoes**: a pick from your own rotation for each workout, plus mileage tracking and replacement reminders
- **Clothing & layering**: head-to-toe outfits based on temperature, weather, effort and whether you run hot or cold, with safety warnings
- **Fueling & hydration**: pre-, during- and post-run guidance from published sports-nutrition guidelines, plus a sweat-rate calculator
- **Recovery**: warm-ups, cooldowns and rest-day routines built around sore areas, with a check-off list

You can get recommendations two ways: through **Ask StrideGuide**, a chat-style assistant with saved history, or through four **guided forms**.

> Rule-based only: no AI services, paid APIs or wearable integrations. All data is entered manually.

Made for MIS325.

## Tech stack

- [Next.js](https://nextjs.org) (App Router, Server Actions) + TypeScript
- Tailwind CSS v4, `next-themes` (light/dark), `lucide-react` icons
- [Supabase](https://supabase.com): email/password auth and Postgres with row-level security
- Vitest for rule-engine unit tests
- Deployed on [Vercel](https://vercel.com)

## Project structure

```
src/
  app/                 Routes (public: /, /login, /signup; app pages in (app)/)
  components/          UI components (forms, results, chat, navigation)
  lib/engine/          Rule engine: shoes, clothing, fueling, recovery, Ask StrideGuide
  lib/actions/         Server Actions (auth, profile, shoes, runs, ask)
  lib/supabase/        Supabase clients for browser and server
  proxy.ts             Session refresh + route protection
supabase/
  migrations/001_schema.sql   Tables, view, trigger, RLS policies
  seed-demo.sql               Optional demo data for a test account
```

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a Supabase project. In **SQL Editor**, run `supabase/migrations/001_schema.sql`.
3. In Supabase, go to **Authentication → Sign In / Providers → Email** and turn **off** "Confirm email".
4. Copy `.env.example` to `.env.local`, then fill in your project URL and anon (publishable) key from **Project Settings → API**.
5. Run the app:
   ```bash
   npm run dev
   ```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Rule-engine unit tests (Vitest) |

## Security

- `.env.local` is gitignored. Only placeholder values are committed (`.env.example`).
- The Supabase service-role key is never used by the app.
- Every table has row-level security, so users can only read and write their own rows.

## Disclaimer

StrideGuide provides general guidance, not medical advice. Nutrition ranges come from published position statements (ACSM 2016 & 2007, ISSN 2017 & 2021, Jeukendrup 2014). Sources are cited in the app.
