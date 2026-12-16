-- StrideGuide schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- All values are stored in metric (km, Celsius, kg, cm, seconds).

-- ---------------------------------------------------------------
-- Profiles (one row per auth user, created automatically on signup)
-- ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  age int check (age is null or (age between 10 and 100)),
  gender text check (gender in ('female','male','nonbinary','prefer_not')),
  height_cm numeric(5,1),
  weight_kg numeric(5,1),
  experience_level text check (experience_level in ('beginner','intermediate','advanced')),
  weekly_distance_km numeric(6,1),
  typical_pace_sec_per_km int,
  goal text check (goal in ('general_fitness','5k','10k','half','marathon','ultra')),
  target_race_date date,
  terrain text check (terrain in ('road','track','trail','treadmill','mixed')),
  foot_strike text check (foot_strike in ('heel','midfoot','forefoot','unsure')),
  arch_type text check (arch_type in ('low','normal','high','unsure')),
  pronation text check (pronation in ('neutral','overpronation','supination','unsure')),
  thermal_tendency text check (thermal_tendency in ('runs_hot','neutral','runs_cold')),
  sweat_level text check (sweat_level in ('light','moderate','heavy')),
  stomach_sensitivity text check (stomach_sensitivity in ('low','moderate','high')),
  caffeine_tolerance text check (caffeine_tolerance in ('none','low','moderate','high')),
  dietary text[] not null default '{}',
  unit_distance text not null default 'mi' check (unit_distance in ('mi','km')),
  unit_temp text not null default 'F' check (unit_temp in ('F','C')),
  unit_weight text not null default 'lb' check (unit_weight in ('lb','kg')),
  sweat_rate_l_per_hr numeric(4,2),
  sweat_rate_updated_at timestamptz,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Shoes
-- ---------------------------------------------------------------
create table if not exists public.shoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nickname text not null,
  brand text,
  model text,
  shoe_type text not null check (shoe_type in ('daily_trainer','max_cushion','tempo_speed','racing_plate','trail','stability')),
  starting_km numeric(7,1) not null default 0,
  lifespan_km numeric(7,1) not null default 644,
  purchase_date date,
  status text not null default 'active' check (status in ('active','retired')),
  created_at timestamptz not null default now()
);
create index if not exists shoes_user_idx on public.shoes (user_id);

-- ---------------------------------------------------------------
-- Runs (planned, then completed)
-- ---------------------------------------------------------------
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  run_date date not null,
  run_type text not null check (run_type in ('easy','long','tempo','intervals','recovery','race')),
  terrain text not null default 'road' check (terrain in ('road','track','trail','treadmill','mixed')),
  planned_distance_km numeric(6,2) not null,
  planned_pace_sec_per_km int,
  temp_c numeric(4,1),
  feels_like_c numeric(4,1),
  conditions text check (conditions in ('sunny','cloudy','rain','snow','thunderstorm','fog')),
  wind text check (wind in ('calm','breezy','strong')),
  humidity text check (humidity in ('low','moderate','high')),
  time_of_day text check (time_of_day in ('dawn','day','dusk','night')),
  planned_shoe_id uuid references public.shoes (id) on delete set null,
  status text not null default 'planned' check (status in ('planned','completed')),
  actual_distance_km numeric(6,2),
  actual_duration_sec int,
  actual_shoe_id uuid references public.shoes (id) on delete set null,
  feel text check (feel in ('great','good','ok','tough','bad')),
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists runs_user_date_idx on public.runs (user_id, run_date);

-- ---------------------------------------------------------------
-- Ask StrideGuide conversations
-- ---------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists conversations_user_idx on public.conversations (user_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

-- ---------------------------------------------------------------
-- Shoe mileage view: starting km + completed run distance
-- security_invoker makes the view respect the caller's RLS.
-- ---------------------------------------------------------------
create or replace view public.shoe_mileage
with (security_invoker = true) as
select
  s.id as shoe_id,
  s.user_id,
  s.starting_km + coalesce(sum(r.actual_distance_km), 0) as total_km,
  count(r.id) as completed_runs
from public.shoes s
left join public.runs r
  on r.actual_shoe_id = s.id and r.status = 'completed'
group by s.id, s.user_id, s.starting_km;

-- ---------------------------------------------------------------
-- Create a profile automatically for every new user
-- ---------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------
-- API access: signed-in users may use these tables (RLS below limits rows).
-- Newer Supabase projects do not grant this automatically.
-- ---------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.shoes, public.runs, public.conversations, public.messages to authenticated;
grant select on public.shoe_mileage to authenticated;

-- ---------------------------------------------------------------
-- Row-level security: every user sees and changes only their own rows
-- ---------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.shoes enable row level security;
alter table public.runs enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "shoes_all_own" on public.shoes;
create policy "shoes_all_own" on public.shoes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "runs_all_own" on public.runs;
create policy "runs_all_own" on public.runs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "conversations_all_own" on public.conversations;
create policy "conversations_all_own" on public.conversations for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "messages_all_own" on public.messages;
create policy "messages_all_own" on public.messages for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = (select auth.uid()))
  );
