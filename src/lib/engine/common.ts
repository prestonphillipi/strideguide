import type { Run, RunContext, RunType, Terrain } from "../types";

export interface RecItem {
  title: string;
  detail?: string;
  why: string;
}

export interface Warning {
  level: "info" | "caution" | "danger";
  text: string;
}

export interface Source {
  label: string;
  url?: string;
}

/** Typical easy-ish pace used when nothing better is known: 6:30 /km (~10:28 /mi). */
export const DEFAULT_PACE_SEC_PER_KM = 390;

export function durationMinutes(distanceKm: number | null, paceSecPerKm: number | null): number | null {
  if (!distanceKm) return null;
  const pace = paceSecPerKm ?? DEFAULT_PACE_SEC_PER_KM;
  return Math.round((distanceKm * pace) / 60);
}

export function contextFromRun(run: Run, fallbackPace?: number | null): RunContext {
  const pace = run.planned_pace_sec_per_km ?? fallbackPace ?? null;
  const dist = run.status === "completed" && run.actual_distance_km ? Number(run.actual_distance_km) : Number(run.planned_distance_km);
  const dur =
    run.status === "completed" && run.actual_duration_sec
      ? Math.round(run.actual_duration_sec / 60)
      : durationMinutes(dist, pace);
  return {
    runType: run.run_type,
    distanceKm: dist,
    paceSecPerKm: pace,
    durationMin: dur,
    terrain: run.terrain,
    tempC: run.temp_c == null ? null : Number(run.temp_c),
    feelsLikeC: run.feels_like_c == null ? null : Number(run.feels_like_c),
    conditions: run.conditions,
    wind: run.wind,
    humidity: run.humidity,
    timeOfDay: run.time_of_day,
  };
}

export function emptyContext(runType: RunType = "easy", terrain: Terrain = "road"): RunContext {
  return {
    runType,
    distanceKm: null,
    paceSecPerKm: null,
    durationMin: null,
    terrain,
    tempC: null,
    feelsLikeC: null,
    conditions: null,
    wind: null,
    humidity: null,
    timeOfDay: null,
  };
}

export const isHardEffort = (t: RunType) => t === "tempo" || t === "intervals" || t === "race";
