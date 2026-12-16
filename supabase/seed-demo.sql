-- StrideGuide demo data for a test account.
-- 1. Sign up for the account on the live site first.
-- 2. Replace the email below with that account's email.
-- 3. Run this in Supabase Dashboard -> SQL Editor.
-- Safe to re-run: it clears that user's shoes and runs first.

do $$
declare
  uid uuid := (select id from auth.users where email = 'REPLACE_WITH_TEST_EMAIL');
  s_daily uuid := gen_random_uuid();
  s_cushion uuid := gen_random_uuid();
  s_tempo uuid := gen_random_uuid();
  s_race uuid := gen_random_uuid();
  s_old uuid := gen_random_uuid();
begin
  if uid is null then
    raise exception 'No user with that email. Sign up first, then edit the email in this script.';
  end if;

  delete from public.runs where user_id = uid;
  delete from public.shoes where user_id = uid;

  update public.profiles set
    display_name = coalesce(display_name, 'Demo Runner'),
    age = 21, gender = 'prefer_not', height_cm = 175, weight_kg = 68,
    experience_level = 'intermediate', weekly_distance_km = 40, typical_pace_sec_per_km = 330,
    goal = 'half', target_race_date = current_date + 45,
    terrain = 'road', foot_strike = 'midfoot', arch_type = 'normal', pronation = 'neutral',
    thermal_tendency = 'runs_cold', sweat_level = 'moderate', stomach_sensitivity = 'moderate',
    caffeine_tolerance = 'moderate', dietary = '{vegetarian}',
    unit_distance = 'mi', unit_temp = 'F', unit_weight = 'lb',
    sweat_rate_l_per_hr = 0.9, sweat_rate_updated_at = now(), onboarded = true, updated_at = now()
  where id = uid;

  insert into public.shoes (id, user_id, nickname, brand, model, shoe_type, starting_km, lifespan_km, purchase_date, status) values
    (s_daily,   uid, 'Daily Driver',  'Brand A', 'Trainer 12',  'daily_trainer', 420, 644, current_date - 200, 'active'),
    (s_cushion, uid, 'Cloud Cruiser', 'Brand B', 'Max 5',       'max_cushion',   120, 644, current_date - 90,  'active'),
    (s_tempo,   uid, 'Tempo Zip',     'Brand C', 'Speed 3',     'tempo_speed',   60,  560, current_date - 60,  'active'),
    (s_race,    uid, 'Race Rocket',   'Brand D', 'Carbon Pro',  'racing_plate',  15,  400, current_date - 30,  'active'),
    (s_old,     uid, 'Old Faithful',  'Brand A', 'Trainer 11',  'daily_trainer', 690, 644, current_date - 500, 'retired');

  -- Completed runs over the last ~6 weeks
  insert into public.runs (user_id, run_date, run_type, terrain, planned_distance_km, planned_pace_sec_per_km, temp_c, conditions, wind, humidity, time_of_day,
                           planned_shoe_id, status, actual_distance_km, actual_duration_sec, actual_shoe_id, feel, notes, completed_at) values
    (uid, current_date - 40, 'easy',      'road', 8.0,  345, 8,  'cloudy', 'calm',   'moderate', 'dawn', s_daily,   'completed', 8.0,  2780, s_daily,   'good',  'Easy shakeout.', now() - interval '40 days'),
    (uid, current_date - 37, 'tempo',     'road', 10.0, 300, 10, 'sunny',  'breezy', 'low',      'day',  s_tempo,   'completed', 10.0, 3010, s_tempo,   'tough', '3 x 2 mi at tempo.', now() - interval '37 days'),
    (uid, current_date - 34, 'long',      'road', 16.0, 350, 6,  'cloudy', 'calm',   'moderate', 'dawn', s_cushion, 'completed', 16.1, 5650, s_cushion, 'great', 'Felt strong.', now() - interval '34 days'),
    (uid, current_date - 30, 'easy',      'road', 8.0,  345, 4,  'rain',   'breezy', 'high',     'dusk', s_daily,   'completed', 8.0,  2800, s_daily,   'ok',    'Wet but fine.', now() - interval '30 days'),
    (uid, current_date - 27, 'intervals', 'track',9.0,  290, 9,  'sunny',  'calm',   'low',      'day',  s_tempo,   'completed', 9.2,  2700, s_tempo,   'good',  '8 x 400m.', now() - interval '27 days'),
    (uid, current_date - 23, 'long',      'road', 18.0, 350, 3,  'cloudy', 'breezy', 'moderate', 'dawn', s_cushion, 'completed', 18.0, 6400, s_cushion, 'good',  'Practiced gels every 35 min.', now() - interval '23 days'),
    (uid, current_date - 19, 'recovery',  'road', 6.0,  370, 2,  'snow',   'calm',   'moderate', 'day',  s_cushion, 'completed', 6.0,  2240, s_cushion, 'ok',    null, now() - interval '19 days'),
    (uid, current_date - 16, 'tempo',     'road', 11.0, 300, 7,  'cloudy', 'calm',   'low',      'dawn', s_tempo,   'completed', 11.0, 3320, s_tempo,   'good',  null, now() - interval '16 days'),
    (uid, current_date - 12, 'long',      'road', 19.0, 345, 1,  'sunny',  'strong', 'low',      'dawn', s_cushion, 'completed', 19.3, 6700, s_cushion, 'tough', 'Windy on the way back.', now() - interval '12 days'),
    (uid, current_date - 8,  'easy',      'trail',8.0,  380, 5,  'cloudy', 'calm',   'moderate', 'day',  s_daily,   'completed', 7.8,  3000, s_daily,   'great', 'Trail loop. Need trail shoes!', now() - interval '8 days'),
    (uid, current_date - 5,  'intervals', 'track',10.0, 285, 6,  'sunny',  'calm',   'low',      'dusk', s_tempo,   'completed', 10.0, 2950, s_tempo,   'good',  '5 x 1K.', now() - interval '5 days'),
    (uid, current_date - 2,  'easy',      'road', 8.0,  345, 0,  'cloudy', 'breezy', 'moderate', 'dawn', s_daily,   'completed', 8.0,  2770, s_daily,   'good',  null, now() - interval '2 days');

  -- Upcoming planned runs
  insert into public.runs (user_id, run_date, run_type, terrain, planned_distance_km, planned_pace_sec_per_km, temp_c, feels_like_c, conditions, wind, humidity, time_of_day, planned_shoe_id) values
    (uid, current_date + 1, 'long',      'road',  20.0, 345, 1,  -3, 'cloudy', 'breezy', 'moderate', 'dawn', s_cushion),
    (uid, current_date + 3, 'tempo',     'road',  10.0, 300, 4,  null, 'rain',  'calm',   'high',     'dusk', s_tempo),
    (uid, current_date + 5, 'easy',      'trail', 8.0,  380, 7,  null, 'fog',   'calm',   'high',     'dawn', null),
    (uid, current_date + 45,'race',      'road',  21.1, 315, 12, null, 'sunny', 'calm',   'low',      'dawn', s_race);
end $$;
