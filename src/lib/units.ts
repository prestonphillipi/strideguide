import type { UnitDistance, UnitTemp, UnitWeight } from "./types";

export const KM_PER_MI = 1.609344;
export const LB_PER_KG = 2.2046226;

export const kmToMi = (km: number) => km / KM_PER_MI;
export const miToKm = (mi: number) => mi * KM_PER_MI;
export const cToF = (c: number) => (c * 9) / 5 + 32;
export const fToC = (f: number) => ((f - 32) * 5) / 9;
export const kgToLb = (kg: number) => kg * LB_PER_KG;
export const lbToKg = (lb: number) => lb / LB_PER_KG;

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

/** Display distance in the user's unit, e.g. "6.2 mi". */
export function fmtDistance(km: number | null | undefined, unit: UnitDistance, digits = 1): string {
  if (km == null || Number.isNaN(km)) return "—";
  const v = unit === "mi" ? kmToMi(km) : km;
  return `${round(v, digits)} ${unit}`;
}

export function toDisplayDistance(km: number, unit: UnitDistance): number {
  return round(unit === "mi" ? kmToMi(km) : km, 2);
}

export function fromDisplayDistance(value: number, unit: UnitDistance): number {
  return unit === "mi" ? miToKm(value) : value;
}

export function fmtTemp(c: number | null | undefined, unit: UnitTemp): string {
  if (c == null || Number.isNaN(c)) return "—";
  return `${Math.round(unit === "F" ? cToF(c) : c)}°${unit}`;
}

export function toDisplayTemp(c: number, unit: UnitTemp): number {
  return Math.round(unit === "F" ? cToF(c) : c);
}

export function fromDisplayTemp(value: number, unit: UnitTemp): number {
  return unit === "F" ? fToC(value) : value;
}

export function fmtWeight(kg: number | null | undefined, unit: UnitWeight): string {
  if (kg == null) return "—";
  return `${round(unit === "lb" ? kgToLb(kg) : kg, 1)} ${unit}`;
}

export function fromDisplayWeight(value: number, unit: UnitWeight): number {
  return unit === "lb" ? lbToKg(value) : value;
}

export function toDisplayWeight(kg: number, unit: UnitWeight): number {
  return round(unit === "lb" ? kgToLb(kg) : kg, 1);
}

// ---------- Pace & duration ----------

/** Parse "8:30" or "8" into seconds. Returns null if invalid. */
export function parsePace(input: string): number | null {
  const s = input.trim();
  if (!s) return null;
  const m = s.match(/^(\d{1,2})(?::(\d{1,2}))?$/);
  if (!m) return null;
  const min = Number(m[1]);
  const sec = m[2] ? Number(m[2]) : 0;
  if (sec >= 60) return null;
  const total = min * 60 + sec;
  return total > 0 ? total : null;
}

/** Seconds → "m:ss". */
export function fmtClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = Math.round(totalSec % 60);
  if (s === 60) return `${m + 1}:00`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Pace stored in sec/km → display in user's unit, e.g. "8:30 /mi". */
export function fmtPace(secPerKm: number | null | undefined, unit: UnitDistance): string {
  if (!secPerKm) return "—";
  const v = unit === "mi" ? secPerKm * KM_PER_MI : secPerKm;
  return `${fmtClock(v)} /${unit}`;
}

/** Pace entered in sec per user unit → sec/km. */
export function paceToSecPerKm(secPerUnit: number, unit: UnitDistance): number {
  return Math.round(unit === "mi" ? secPerUnit / KM_PER_MI : secPerUnit);
}

export function paceToDisplaySec(secPerKm: number, unit: UnitDistance): number {
  return Math.round(unit === "mi" ? secPerKm * KM_PER_MI : secPerKm);
}

/** Seconds → "1h 05m" or "42m". */
export function fmtDuration(totalSec: number | null | undefined): string {
  if (totalSec == null || Number.isNaN(totalSec)) return "—";
  const mins = Math.round(totalSec / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

/** Parse "1:05:30", "45:00" or "45" (minutes) into seconds. */
export function parseDuration(input: string): number | null {
  const s = input.trim();
  if (!s) return null;
  const parts = s.split(":").map((p) => p.trim());
  if (parts.some((p) => !/^\d+$/.test(p))) return null;
  const n = parts.map(Number);
  if (n.length === 1) return n[0] * 60;
  if (n.length === 2) return n[0] * 60 + n[1];
  if (n.length === 3) return n[0] * 3600 + n[1] * 60 + n[2];
  return null;
}

export function estimateDurationSec(distanceKm: number | null, paceSecPerKm: number | null): number | null {
  if (!distanceKm || !paceSecPerKm) return null;
  return Math.round(distanceKm * paceSecPerKm);
}
