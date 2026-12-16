import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseEnv } from "./env";
import type { Profile } from "@/lib/types";

export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component; the proxy refreshes sessions instead.
        }
      },
    },
  });
}

/** Returns the signed-in user and a client, or redirects to /login. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, user: data.user };
});

/** Loads the current user's profile (created by DB trigger at signup). */
export const getProfile = cache(async (): Promise<Profile> => {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (data) return normalizeProfile(data);
  // Fallback if the trigger hasn't run: create the row.
  const { data: created } = await supabase
    .from("profiles")
    .upsert({ id: user.id, display_name: user.email?.split("@")[0] ?? null })
    .select("*")
    .single();
  return normalizeProfile(created ?? { id: user.id });
});

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// Postgres numeric columns come back as strings; coerce them.
export function normalizeProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    display_name: (row.display_name as string) ?? null,
    age: num(row.age),
    gender: (row.gender as Profile["gender"]) ?? null,
    height_cm: num(row.height_cm),
    weight_kg: num(row.weight_kg),
    experience_level: (row.experience_level as Profile["experience_level"]) ?? null,
    weekly_distance_km: num(row.weekly_distance_km),
    typical_pace_sec_per_km: num(row.typical_pace_sec_per_km),
    goal: (row.goal as Profile["goal"]) ?? null,
    target_race_date: (row.target_race_date as string) ?? null,
    terrain: (row.terrain as Profile["terrain"]) ?? null,
    foot_strike: (row.foot_strike as Profile["foot_strike"]) ?? null,
    arch_type: (row.arch_type as Profile["arch_type"]) ?? null,
    pronation: (row.pronation as Profile["pronation"]) ?? null,
    thermal_tendency: (row.thermal_tendency as Profile["thermal_tendency"]) ?? null,
    sweat_level: (row.sweat_level as Profile["sweat_level"]) ?? null,
    stomach_sensitivity: (row.stomach_sensitivity as Profile["stomach_sensitivity"]) ?? null,
    caffeine_tolerance: (row.caffeine_tolerance as Profile["caffeine_tolerance"]) ?? null,
    dietary: (row.dietary as Profile["dietary"]) ?? [],
    unit_distance: (row.unit_distance as Profile["unit_distance"]) ?? "mi",
    unit_temp: (row.unit_temp as Profile["unit_temp"]) ?? "F",
    unit_weight: (row.unit_weight as Profile["unit_weight"]) ?? "lb",
    sweat_rate_l_per_hr: num(row.sweat_rate_l_per_hr),
    sweat_rate_updated_at: (row.sweat_rate_updated_at as string) ?? null,
    onboarded: Boolean(row.onboarded),
  };
}
