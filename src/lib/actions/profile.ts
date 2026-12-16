"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { fromDisplayDistance, fromDisplayWeight, paceToSecPerKm, parsePace } from "@/lib/units";
import {
  ARCH_TYPES, CAFFEINE, DIETARY, EXPERIENCE, FOOT_STRIKES, GENDERS, GOALS, PRONATIONS, SENSITIVITY, SWEAT_LEVELS, TERRAINS, THERMAL, values,
} from "@/lib/options";
import type { UnitDistance, UnitWeight } from "@/lib/types";
import { numOrNull, oneOf, str, type ActionState } from "./helpers";

export async function saveProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  const unit_distance = (oneOf(str(fd, "unit_distance"), ["mi", "km"] as const) ?? "mi") as UnitDistance;
  const unit_weight = (oneOf(str(fd, "unit_weight"), ["lb", "kg"] as const) ?? "lb") as UnitWeight;
  const unit_temp = oneOf(str(fd, "unit_temp"), ["F", "C"] as const) ?? "F";

  const name = str(fd, "display_name");
  if (!name) return { error: "Please enter your name." };

  const age = numOrNull(fd, "age");
  if (age != null && (age < 10 || age > 100)) return { error: "Age must be between 10 and 100." };

  const weight = numOrNull(fd, "weight");
  const weight_kg = weight != null && weight > 0 ? Math.round(fromDisplayWeight(weight, unit_weight) * 10) / 10 : null;
  if (weight_kg != null && (weight_kg < 25 || weight_kg > 250)) return { error: "Please check your weight." };

  let height_cm: number | null = null;
  if (unit_weight === "lb") {
    const ft = numOrNull(fd, "height_ft");
    const inch = numOrNull(fd, "height_in");
    if (ft != null || inch != null) height_cm = Math.round(((ft ?? 0) * 12 + (inch ?? 0)) * 2.54 * 10) / 10;
  } else {
    height_cm = numOrNull(fd, "height_cm");
  }
  if (height_cm != null && (height_cm < 100 || height_cm > 250)) return { error: "Please check your height." };

  const weekly = numOrNull(fd, "weekly_distance");
  const paceStr = str(fd, "typical_pace");
  const paceSec = paceStr ? parsePace(paceStr) : null;
  if (paceStr && !paceSec) return { error: "Enter pace as minutes:seconds, e.g. 9:30." };

  const dietary = fd.getAll("dietary").map(String).filter((d) => (values(DIETARY) as string[]).includes(d));

  const row = {
    id: user.id,
    display_name: name,
    age,
    gender: oneOf(str(fd, "gender"), values(GENDERS)),
    height_cm,
    weight_kg,
    experience_level: oneOf(str(fd, "experience_level"), values(EXPERIENCE)),
    weekly_distance_km: weekly != null && weekly >= 0 ? Math.round(fromDisplayDistance(weekly, unit_distance) * 10) / 10 : null,
    typical_pace_sec_per_km: paceSec ? paceToSecPerKm(paceSec, unit_distance) : null,
    goal: oneOf(str(fd, "goal"), values(GOALS)),
    target_race_date: str(fd, "target_race_date"),
    terrain: oneOf(str(fd, "terrain"), values(TERRAINS)),
    foot_strike: oneOf(str(fd, "foot_strike"), values(FOOT_STRIKES)),
    arch_type: oneOf(str(fd, "arch_type"), values(ARCH_TYPES)),
    pronation: oneOf(str(fd, "pronation"), values(PRONATIONS)),
    thermal_tendency: oneOf(str(fd, "thermal_tendency"), values(THERMAL)),
    sweat_level: oneOf(str(fd, "sweat_level"), values(SWEAT_LEVELS)),
    stomach_sensitivity: oneOf(str(fd, "stomach_sensitivity"), values(SENSITIVITY)),
    caffeine_tolerance: oneOf(str(fd, "caffeine_tolerance"), values(CAFFEINE)),
    dietary,
    unit_distance,
    unit_temp,
    unit_weight,
    onboarded: true,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("profiles").upsert(row);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  if (fd.get("from") === "onboarding") redirect("/dashboard");
  return { ok: "Profile saved." };
}

export async function saveSweatRate(lPerHr: number): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  if (!(lPerHr > 0 && lPerHr < 5)) return { error: "That sweat rate looks out of range." };
  const { error } = await supabase
    .from("profiles")
    .update({ sweat_rate_l_per_hr: Math.round(lPerHr * 100) / 100, sweat_rate_updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Sweat rate saved to your profile. Hydration advice will now use it." };
}

export async function skipOnboarding() {
  const { supabase, user } = await requireUser();
  await supabase.from("profiles").update({ onboarded: true }).eq("id", user.id);
  redirect("/dashboard");
}
