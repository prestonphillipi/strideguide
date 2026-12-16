import "server-only";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/supabase/server";
import type { Run, Shoe, ShoeWithMileage } from "@/lib/types";

const n = (v: unknown) => (v == null ? null : Number(v));

export function normalizeRun(r: Record<string, unknown>): Run {
  return {
    ...(r as unknown as Run),
    planned_distance_km: Number(r.planned_distance_km),
    planned_pace_sec_per_km: n(r.planned_pace_sec_per_km),
    temp_c: n(r.temp_c),
    feels_like_c: n(r.feels_like_c),
    actual_distance_km: n(r.actual_distance_km),
    actual_duration_sec: n(r.actual_duration_sec),
  };
}

/** Today's date (YYYY-MM-DD) in the user's time zone (from the tz cookie). */
export async function todayISO(): Promise<string> {
  const raw = (await cookies()).get("tz")?.value;
  const tz = raw ? decodeURIComponent(raw) : undefined;
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz || "America/Chicago" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export async function getShoes(): Promise<ShoeWithMileage[]> {
  const { supabase } = await requireUser();
  const [{ data: shoes }, { data: miles }] = await Promise.all([
    supabase.from("shoes").select("*").order("status").order("created_at", { ascending: false }),
    supabase.from("shoe_mileage").select("*"),
  ]);
  const byId = new Map((miles ?? []).map((m) => [m.shoe_id as string, m]));
  return (shoes ?? []).map((s: Shoe) => {
    const m = byId.get(s.id);
    return {
      ...s,
      starting_km: Number(s.starting_km),
      lifespan_km: Number(s.lifespan_km),
      total_km: m ? Number(m.total_km) : Number(s.starting_km),
      completed_runs: m ? Number(m.completed_runs) : 0,
    };
  });
}

export async function getRuns(): Promise<Run[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("runs").select("*").order("run_date", { ascending: false }).order("created_at", { ascending: false });
  return (data ?? []).map(normalizeRun);
}

export async function getUpcomingRuns(): Promise<Run[]> {
  const { supabase } = await requireUser();
  const today = await todayISO();
  const { data } = await supabase
    .from("runs")
    .select("*")
    .eq("status", "planned")
    .gte("run_date", today)
    .order("run_date", { ascending: true })
    .limit(20);
  return (data ?? []).map(normalizeRun);
}

export async function getRun(id: string): Promise<Run | null> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("runs").select("*").eq("id", id).maybeSingle();
  return data ? normalizeRun(data) : null;
}
