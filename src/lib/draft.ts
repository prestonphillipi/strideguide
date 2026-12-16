import type { Conditions, Humidity, Run, RunContext, RunType, Terrain, TimeOfDay, UnitDistance, UnitTemp, Wind } from "./types";
import { durationMinutes } from "./engine/common";
import { fmtClock, fromDisplayDistance, fromDisplayTemp, paceToDisplaySec, paceToSecPerKm, parsePace, toDisplayDistance, toDisplayTemp } from "./units";

/** Run details as typed in a form (in the user's display units). */
export interface RunDraft {
  date: string;
  runType: RunType;
  terrain: Terrain;
  distance: string;
  pace: string;
  duration: string; // minutes, optional override used by guided forms
  temp: string;
  feelsLike: string;
  conditions: Conditions | "";
  wind: Wind | "";
  humidity: Humidity | "";
  timeOfDay: TimeOfDay | "";
  shoeId: string;
}

export function emptyDraft(today: string, terrain: Terrain = "road", defaultPaceSecPerKm?: number | null, ud: UnitDistance = "mi"): RunDraft {
  return {
    date: today,
    runType: "easy",
    terrain,
    distance: "",
    pace: defaultPaceSecPerKm ? fmtClock(paceToDisplaySec(defaultPaceSecPerKm, ud)) : "",
    duration: "",
    temp: "",
    feelsLike: "",
    conditions: "",
    wind: "",
    humidity: "",
    timeOfDay: "",
    shoeId: "",
  };
}

export function runToDraft(run: Run, ud: UnitDistance, ut: UnitTemp): RunDraft {
  return {
    date: run.run_date,
    runType: run.run_type,
    terrain: run.terrain,
    distance: String(toDisplayDistance(Number(run.planned_distance_km), ud)),
    pace: run.planned_pace_sec_per_km ? fmtClock(paceToDisplaySec(run.planned_pace_sec_per_km, ud)) : "",
    duration: "",
    temp: run.temp_c == null ? "" : String(toDisplayTemp(Number(run.temp_c), ut)),
    feelsLike: run.feels_like_c == null ? "" : String(toDisplayTemp(Number(run.feels_like_c), ut)),
    conditions: run.conditions ?? "",
    wind: run.wind ?? "",
    humidity: run.humidity ?? "",
    timeOfDay: run.time_of_day ?? "",
    shoeId: run.planned_shoe_id ?? "",
  };
}

const RUN_TYPES: RunType[] = ["easy", "long", "tempo", "intervals", "recovery", "race"];

/** Build a draft from query params like ?type=long&km=16&tc=2&cond=rain (used by Ask links). */
export function paramsToDraft(
  base: RunDraft,
  p: Record<string, string | string[] | undefined>,
  ud: UnitDistance,
  ut: UnitTemp,
): RunDraft {
  const g = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : undefined);
  const d = { ...base };
  const type = g("type");
  if (type && RUN_TYPES.includes(type as RunType)) d.runType = type as RunType;
  const km = Number(g("km"));
  if (km > 0) d.distance = String(toDisplayDistance(km, ud));
  const min = Number(g("min"));
  if (min > 0 && !(km > 0)) d.duration = String(min);
  const tc = g("tc");
  if (tc != null && tc !== "" && !Number.isNaN(Number(tc))) d.temp = String(toDisplayTemp(Number(tc), ut));
  if (g("cond")) d.conditions = g("cond") as Conditions;
  if (g("wind")) d.wind = g("wind") as Wind;
  if (g("hum")) d.humidity = g("hum") as Humidity;
  if (g("tod")) d.timeOfDay = g("tod") as TimeOfDay;
  if (g("terrain")) d.terrain = g("terrain") as Terrain;
  return d;
}

export function draftToContext(d: RunDraft, ud: UnitDistance, ut: UnitTemp, fallbackPace?: number | null): RunContext {
  const dist = parseFloat(d.distance);
  const distanceKm = dist > 0 ? fromDisplayDistance(dist, ud) : null;
  const paceSec = parsePace(d.pace);
  const paceSecPerKm = paceSec ? paceToSecPerKm(paceSec, ud) : (fallbackPace ?? null);
  const durOverride = parseFloat(d.duration);
  const temp = d.temp.trim() === "" ? null : parseFloat(d.temp);
  const feels = d.feelsLike.trim() === "" ? null : parseFloat(d.feelsLike);
  return {
    runType: d.runType,
    distanceKm,
    paceSecPerKm,
    durationMin: durOverride > 0 ? Math.round(durOverride) : durationMinutes(distanceKm, paceSecPerKm),
    terrain: d.terrain,
    tempC: temp == null || Number.isNaN(temp) ? null : fromDisplayTemp(temp, ut),
    feelsLikeC: feels == null || Number.isNaN(feels) ? null : fromDisplayTemp(feels, ut),
    conditions: d.conditions || null,
    wind: d.wind || null,
    humidity: d.humidity || null,
    timeOfDay: d.timeOfDay || null,
  };
}
