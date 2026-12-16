# StrideGuide — Development Plan

**StrideGuide** is a personalized, rule-based running assistant. Runners save a profile, a shoe rotation and planned runs, then get recommendations for shoes, clothing, fueling and hydration, and recovery, either through the chat-style **Ask StrideGuide** assistant or through four guided forms.

- **Course:** MIS325. Due tonight.
- **Guiding principle:** Ship a complete, working, polished app first. Add nothing beyond what is listed here.

---

## 1. Course requirements checklist

| Requirement | How it is met |
|---|---|
| Next.js application | Next.js (App Router) + TypeScript |
| Public GitHub repository | `github.com/prestonphillipi/strideguide`, created with `gh` when ready to publish |
| Working Vercel URL | Vercel project imported from the GitHub repo |
| Supabase auth + persistent data | Email/password auth (email confirmation **off**) + Postgres tables protected by RLS |
| "Made for MIS325" on every page | A shared `<Footer>` in the root layout, so it appears on every page, including login and signup |
| Working test account | Created on the live site after deployment and loaded with demo data. Credentials go **only** in the Stage 2 document, never in the repo. |
| Stage 2 submission document | Drafted at the end from this plan, with the live URL, repo link, test login and feature summary |
| Demonstration video | A demo script (click path + talking points) is provided; you record it |

**Workflow:** Plan → Build → Test → Commit → Push to GitHub → Configure Supabase → Deploy to Vercel.

The database SQL is written during Build. Supabase setup, which you'll do through a guided walkthrough, must be finished before login and saved data can be tested end to end. The rule engine is unit-tested before then, so most testing does not wait on Supabase.

---

## 2. Tech stack

All tools are free. No paid APIs, no AI services, no external data sources.

- **Framework:** Next.js 15+ (App Router, Server Components, Server Actions), TypeScript
- **Styling:** Tailwind CSS, CSS-variable theme tokens, `next-themes` for the light/dark toggle
- **Icons:** `lucide-react`. Body-area icons are small custom inline SVGs.
- **Auth and database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Validation:** `zod` for form input
- **Testing:** `vitest` unit tests for the rule engine, plus `next build`, lint and a manual browser smoke test
- **Hosting:** Vercel (Hobby plan)
- **Fonts:** `next/font`, using Outfit (headings) and Inter (body)

---

## 3. Security and credentials

- `.env.local` holds `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. It is **gitignored**.
- `.env.example` has placeholder values only and is committed.
- The Supabase **service-role key is never used** in the app and never committed.
- Every table has **row-level security** so users can read and write only their own rows (`user_id = auth.uid()`).
- On Vercel, environment variables are entered in the project settings, not in code.
- The test-account password appears only in the private Stage 2 document.
- A check before each push: `git grep` for keys and `git status` to confirm `.env.local` is not tracked.

---

## 4. Data model (Supabase Postgres)

Values are stored in **metric** (km, °C, kg, cm, seconds) and converted for display according to each user's unit preferences.

### `profiles` (1 row per user, created automatically by a trigger when a user signs up)
- `id` (uuid, PK, references `auth.users`), `display_name`
- **Basics (optional):** `age`, `gender`, `height_cm`, `weight_kg`
- **Experience:** `experience_level` (beginner, intermediate, advanced), `weekly_distance_km`, `typical_pace_sec_per_km`
- **Goals:** `goal` (general_fitness, 5k, 10k, half, marathon, ultra), `target_race_date` (optional)
- **Running style:** `terrain` (road, track, trail, treadmill, mixed), `foot_strike`, `arch_type`, `pronation`. Each includes `unsure`.
- **Comfort:** `thermal_tendency` (runs_hot, neutral, runs_cold), `sweat_level` (light, moderate, heavy), `stomach_sensitivity` (low, moderate, high), `caffeine_tolerance` (none, low, moderate, high)
- **Diet:** `dietary` (text[]: vegetarian, vegan, gluten_free, dairy_free; empty means no restrictions)
- **Units:** `unit_distance` (mi, km), `unit_temp` (F, C), `unit_weight` (lb, kg)
- **Sweat rate:** `sweat_rate_l_per_hr` (nullable), `sweat_rate_updated_at`
- `created_at`, `updated_at`

### `shoes`
- `id`, `user_id`, `nickname`, `brand`, `model`
- `shoe_type` (daily_trainer, max_cushion, tempo_speed, racing_plate, trail, stability)
- `starting_km` (default 0), `lifespan_km` (default 644, which is 400 mi; adjustable), `purchase_date`
- `status` (active, retired), `created_at`
- **Current mileage** = `starting_km` + the total actual distance of completed runs that used this shoe. It is computed with a SQL view `shoe_mileage`, so it never drifts out of sync.

### `runs` (planned runs, and the same runs once completed)
- `id`, `user_id`, `run_date`, `run_type` (easy, long, tempo, intervals, recovery, race), `terrain`
- **Planned:** `planned_distance_km`, `planned_pace_sec_per_km`. Duration is calculated, not stored.
- **Weather:** `temp_c`, `feels_like_c` (nullable), `conditions` (sunny, cloudy, rain, snow, thunderstorm, fog), `wind` (calm, breezy, strong), `humidity` (low, moderate, high), `time_of_day` (dawn, day, dusk, night)
- `planned_shoe_id`
- `status` (planned, completed)
- **Completion:** `actual_distance_km`, `actual_duration_sec`, `actual_shoe_id`, `feel` (great, good, ok, tough, bad), `notes`, `completed_at`

### `conversations` / `messages` (Ask StrideGuide history)
- **`conversations`:** `id`, `user_id`, `title`, `created_at`, `updated_at`
- **`messages`:** `id`, `conversation_id`, `user_id`, `role` (user, assistant), `content` (text), `payload` (jsonb: structured answer cards, follow-up requests, links), `created_at`
- Deleting a conversation removes its messages through `on delete cascade`. A "Delete all history" option is also available.

**Not stored:** exercise check-offs in recovery routines are kept in the browser (`localStorage`) for the current routine, which keeps the build simple.

**Migrations:** `supabase/migrations/001_schema.sql` (tables, view, trigger, RLS policies) and `supabase/seed-demo.sql` (demo data for the test account).

---

## 5. Pages and navigation

Navigation is a bottom tab bar on mobile and a sidebar on desktop. The tabs are **Dashboard · Ask · Runs · Shoes · More**. The More/sidebar section holds the guided forms (Shoes, Clothing, Fuel, Recovery), Sweat Rate, Profile, theme toggle and sign out. The footer on every page reads **"Made for MIS325"**.

| Route | Purpose |
|---|---|
| `/` | Public landing page: hero, feature highlights, sign up / log in |
| `/login`, `/signup` | Email and password. Signup goes straight to profile setup, since there's no email confirmation |
| `/onboarding` | A short multi-step profile setup (can be skipped and finished later) |
| `/dashboard` | Greeting, weekly and monthly distance, run count, next upcoming runs, shoe mileage bars with replacement alerts, Ask StrideGuide quick-entry with suggested questions |
| `/ask`, `/ask/[id]` | Chat interface, a conversation list (new, view, delete), suggested-question chips, inline follow-up forms |
| `/runs` | Upcoming planned runs plus a running history list with totals |
| `/runs/new`, `/runs/[id]/edit` | Planned-run form (live estimated duration from distance × pace) |
| `/runs/[id]` | Run detail with all four recommendations for that run, and a "Mark completed" form |
| `/shoes` | Shoe rotation: add, edit, delete, retire; mileage progress bar; lifespan setting; replacement reminder |
| `/guide/shoes`, `/guide/clothing`, `/guide/fueling`, `/guide/recovery` | Guided forms. Each can be **pre-filled from a saved run** (`?run=<id>`) or filled in without saving anything |
| `/tools/sweat-rate` | Sweat-rate calculator, with an option to save the result to the profile |
| `/profile` | Edit the profile anytime, in sections, using dropdowns and toggle chips |

Protected routes are guarded by Next.js middleware. Users who are not logged in are redirected to `/login`.

---

## 6. Rule engine (`src/lib/engine/`)

The engine is pure TypeScript functions with no database or UI code, so each one is unit-tested. Every recommendation comes back as structured items with a short **"why"** explanation.

**Common input:** a `RunContext` (run type, distance, pace, duration, terrain, weather) plus a `RunnerProfile`. A helper fills missing context from the profile or the next planned run.

### 6.1 Shoes (`shoes.ts`)
- Run type maps to preferred categories, in order:
  - easy/recovery → daily trainer, max cushion
  - long → max cushion, daily trainer
  - tempo/intervals → tempo/speed, then racing plate
  - race → racing plate, then tempo/speed
  - any trail terrain → trail
- **Stability adjustment:** if pronation is flat/overpronation, stability shoes are preferred among comparable options.
- The app picks from the user's **active** shoes and considers wear, preferring pairs that are not near the end of their life. It explains the pick.
- **No suitable shoe:** the app recommends a category and explains why it helps. Recommendations are by category only, never by product.
- **Replacement status:** below 75% of lifespan is "Good"; 75–100% is "Plan a replacement"; above 100% is "Past expected lifespan". The note "Mileage is a guideline; also watch for flattened cushioning, outsole wear and new aches" always appears.

### 6.2 Clothing (`clothing.ts`)
- **Base temperature** = feels-like, or the actual temperature if feels-like is blank.
- **"Dress-for" temperature** = base + an intensity adjustment + a runner adjustment:
  - Intensity: easy/recovery **+10°F**, long **+10°F**, tempo/intervals/race **+15–20°F**
  - Runner: runs hot **+5°F**, runs cold **−5°F**
  - Longer runs (over 90 minutes) in the cold get an extra-layer or carry-option note
- **Temperature bands** (≥70°F, 60s, 50s, 40s, 30s, 20s, 10s, under 10°F) set the base outfit.
- **Weather modifiers:**
  - Rain: water-resistant shell, brimmed cap, anti-chafe
  - Snow/ice: traction devices, wool socks
  - Wind: wind-resistant shell
  - High humidity: lighter, technical fabrics
  - Sun: sunglasses, sunscreen
  - Dawn/dusk/night: reflective gear, lights, headlamp
- **Output groups:** Headwear · Upper body & layering · Lower body · Gloves & socks · Accessories & visibility
- **Safety warnings:**
  - Heat (feels-like ≥ 90°F): heat-illness risk, slow down, consider moving indoors or to the treadmill
  - Extreme cold or wind chill (≤ 0°F / −18°C): frostbite risk to exposed skin
  - Thunderstorm: do not run outside
  - Fog or darkness: visibility
  - Snow or ice: slip risk

### 6.3 Fueling & hydration (`fueling.ts`, `hydration.ts`)

Ranges are general guidelines. Each section cites its sources.

**Pre-run**
- Run under 60 minutes: a small snack is optional.
- Long runs and races: about 1–4 g carbohydrate per kg body weight, eaten 1–4 hours before. *(ACSM/AND/DC Joint Position Statement on Nutrition and Athletic Performance, 2016.)*
- Pre-hydration: about 5–7 ml per kg, roughly 4 hours before. *(ACSM Position Stand: Exercise and Fluid Replacement, 2007.)*
- Caffeine is suggested only if the runner's tolerance allows it, at a conservative dose within the 3–6 mg/kg evidence range. *(ISSN Position Stand: Caffeine and Exercise Performance, 2021.)*

**During the run** *(Jeukendrup, 2014)*
- Under 45 minutes: no fuel needed.
- 45–75 minutes: optional small amounts.
- 1–2.5 hours: 30–60 g carbohydrate per hour.
- Over 2.5 hours: up to about 60–90 g per hour, if the runner has trained their gut. Runners with high stomach sensitivity get a lower starting range and a "practice in training" note.
- The app converts these to examples, such as "about 1 gel every 30–40 minutes" (1 gel ≈ 25 g, 1 banana ≈ 27 g, 500 ml sports drink ≈ 30 g), with options filtered by diet.

**Hydration**
- Use the runner's saved sweat rate if there is one. Otherwise use the sweating level, temperature and humidity to pick a point in the 400–800 ml per hour range.
- Fluid advice is **capped** so it never exceeds fluid losses. A "don't gain weight during a run" note covers hyponatremia risk.
- Electrolytes: sodium is suggested for long runs, heat, or heavy sweaters.

**Post-run**
- Protein: about 0.25–0.3 g per kg. *(ISSN Position Stand: Nutrient Timing, 2017.)*
- Carbohydrate: about 1.0–1.2 g per kg per hour for the first few hours after hard or long sessions.
- Rehydration: about 1.25–1.5 L per kg of body weight lost.
- Meal ideas are filtered by diet (vegan, vegetarian, gluten-free, dairy-free).

**Sweat-rate calculator**
- Formula: (pre-run kg − post-run kg + fluid consumed L − urine L) ÷ hours.
- Results are shown in L per hour and in the user's units, with a sanity check for unusual values.
- The result can be saved to the profile.

**Disclaimer** on every fueling view: "General guidance, not medical advice."

### 6.4 Recovery (`recovery.ts`, `exercises.ts`)
- **Exercise library** of about 30 exercises, stored as typed data. Each has a name, target muscle group or body area (with icon), reps or duration, step-by-step instructions, benefits, phase tags (pre-run, post-run, rest day) and intensity tags.
- **Routine builder:**
  - Pre-run warm-ups are longer for tempo, intervals and races.
  - Post-run cooldowns are scaled by duration.
  - Rest days include foam rolling, mobility and running-specific strength work.
  - Exercises for sore or tight areas (calves, hamstrings, quads, hips, glutes, lower back, feet) are placed first.
- **Display:** estimated total routine time and check-off boxes with a progress bar.
- **Safety:** stop and see a qualified professional for sharp, persistent or worsening pain. There is no diagnosis or treatment advice.

### 6.5 Ask StrideGuide (`ask/`)
- **`intents.ts`:** about 20 intents across shoes, clothing, fueling, hydration, recovery and general topics. Each intent has keywords and synonyms and lists the context it needs. Examples:
  - `shoe_for_run`, `shoe_replace`
  - `what_to_wear`
  - `gels_count`, `pre_run_meal`, `race_morning`, `post_run_food`
  - `hydration_amount`, `sweat_rate`
  - `recover_after`, `warmup`, `sore_area`
- **`extract.ts`:** pulls details from the question with regular expressions:
  - distance ("10 miles", "5k", "half marathon")
  - temperature ("35°F", "30 degrees")
  - duration ("90 min")
  - run type ("long run", "tempo", "race")
  - weather words ("rain", "windy", "snow")
  - time references ("tomorrow", "morning")
- **Context resolution:** details from the question come first, then the matching or next saved planned run, then the profile.
- **Follow-ups:** if something required is still missing (such as temperature for a clothing question), the assistant replies with a small inline form. Submitting it completes the answer.
- **Answers:** a summary card, an expandable **"Why?"**, and a "Open full guide →" link to the relevant guided form.
- **Fallback:** "I'm a rule-based assistant and don't have an answer for that yet," followed by buttons for the four guided forms.
- **Suggested questions** adapt to context (for example, an upcoming long run or a shoe past its lifespan). The defaults include:
  - What shoes should I wear for my long run?
  - How should I dress for a cold morning run?
  - How many energy gels should I bring?
  - What should I eat before my race?
  - How should I recover after a long run?
  - When should I replace my running shoes?
- A **"Rule-based assistant · not AI"** badge appears in the chat header.

---

## 7. Design system

- **Colors:**
  - Electric orange accent (`#FF5A1F` range) for primary buttons, progress bars and highlights
  - Deep navy (`#0B1B33`) for text and the dark-mode background
  - White and soft gray (`#F4F6F9`) for light-mode surfaces
  - Green, amber and red status colors for shoe wear
- **Type:** Outfit (bold headings), Inter (body). Numbers like distance and pace are large and prominent, a common pattern in fitness apps.
- **Components:** rounded-2xl cards, pill chips for selectable options, segmented controls, stat tiles, progress bars, collapsible "Why?" panels, toasts.
- **Motion:** CSS-only fade and slide-in for cards, animated progress-bar fills, page transitions under 200 ms, and `prefers-reduced-motion` respected.
- **Logo:** a simple SVG mark (a stylized stride/chevron "S" in orange) plus the "StrideGuide" wordmark. It is used in the nav, the favicon and the landing page.
- **Style:** inspired by modern running apps without copying any of them. Layouts are mobile-first and tested at 375 px and on desktop widths.

---

## 8. Build order

Phases are ordered so a working, deployable app exists as early as possible.

1. **Scaffold:** `create-next-app` (TypeScript, Tailwind, App Router, ESLint), dependencies, theme tokens, fonts, logo, app shell (sidebar, bottom nav, footer), dark-mode toggle, `.env.example`, `.gitignore`, `git init`.
2. **Database SQL:** schema, `shoe_mileage` view, profile-creation trigger, RLS policies, demo seed script.
3. **Auth:** Supabase clients (browser and server), middleware, login, signup, sign out, landing page.
4. **Rule engine + unit tests:** units and pace helpers, shoes, clothing, fueling and hydration, recovery plus the exercise library, Ask intents and extraction. Vitest cases for each.
5. **Profile and onboarding:** sectioned form with dropdowns and chips.
6. **Shoes:** add, edit, delete, retire; mileage bars; reminders.
7. **Runs:** create and edit planned runs with the calculated duration, run detail with recommendations, completion form, history.
8. **Guided forms:** Shoes, Clothing, Fueling, Recovery (pre-filled from a saved run or entered directly), plus the sweat-rate calculator.
9. **Ask StrideGuide:** chat UI, conversation history (new, view, delete, delete all), suggested chips, follow-up forms, fallback.
10. **Dashboard:** stats, upcoming runs, shoe mileage, Ask quick-entry.
11. **Polish:** empty states, loading skeletons, animations, responsive QA, accessibility pass (labels, contrast, focus states).

**Fallback order if time runs short** (cut from the end first):
1. Contextual (adaptive) suggested questions. Keep the static defaults.
2. Onboarding wizard. Profile editing alone still meets the requirement.
3. Dashboard extras beyond stats, upcoming runs and shoes.

---

## 9. Testing

- **Unit tests (vitest):** engine rules. Examples:
  - The long run picks the max-cushion shoe.
  - The no-trail-shoe case recommends the trail category.
  - 35°F tempo + runs cold → the correct band.
  - Thunderstorm → warning.
  - A 2-hour run → 30–60 g/h.
  - Vegan diet filters out honey and whey.
  - The sweat-rate formula is correct.
  - Fluid cap holds.
  - Intent matching and extraction work for each suggested question.
  - Fallback triggers for questions that don't match.
- **Static checks:** `npm run lint` and `npm run build` must pass.
- **Manual smoke test** in the browser against local dev:
  1. Sign up → onboarding → profile
  2. Add 3 shoes → plan a run → view recommendations → complete it → mileage updates
  3. Ask each suggested question → follow-up form → delete history
  4. Toggle dark mode → check the footer on every page → check mobile width
- **RLS check:** a second account cannot see the first account's data.
- Repeat the smoke test on the live Vercel URL after deployment.

---

## 10. Supabase setup (guided walkthrough when we reach it)

1. Create a project at supabase.com (free tier) and save the database password somewhere private.
2. **Authentication → Sign In / Providers → Email:** keep Email enabled and turn **off "Confirm email"**.
3. **SQL Editor:** run `001_schema.sql` (tables, view, trigger, RLS).
4. **Project Settings → API:** copy the Project URL and anon/publishable key into `.env.local` yourself. Do not paste them into chat.
5. **Authentication → URL Configuration:** add `http://localhost:3000` and, later, the Vercel URL.

## 11. GitHub and Vercel

1. Run the pre-push secret check, then `gh repo create prestonphillipi/strideguide --public --source . --push`.
2. Vercel: sign in with GitHub → **Add New Project** → import `strideguide` → add the two `NEXT_PUBLIC_SUPABASE_*` environment variables → Deploy.
3. Add the Vercel URL to Supabase's URL configuration, then run the live smoke test.
4. Create the **professor test account** on the live site and load demo data (profile, 3–4 shoes, several completed runs, 2 upcoming runs, one saved conversation).

## 12. Submission materials

- **`README.md`:** overview, features, tech stack, setup steps, live URL. No secrets.
- **Stage 2 document draft:** project description, features, architecture, data model, rule-engine approach and sources, testing, links, and the test account (added by you).
- **Demo video script:** a click-through of about 3–5 minutes covering every major feature.

---

## 13. Out of scope for v1

Smartwatch or Strava integrations, weather or nutrition APIs, AI or LLM services, a saved clothing wardrobe, detailed injury history, a shoe product catalog, social features, password-reset email flows, and native mobile apps.

## 14. Known risk

- **OneDrive sync:** this folder is synced by OneDrive, and `node_modules` and `.next` contain many files that can slow the build. If builds are sluggish, pause OneDrive syncing while working or move the project to an unsynced folder such as `C:\dev\strideguide`.
