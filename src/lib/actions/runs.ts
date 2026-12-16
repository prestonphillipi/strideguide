"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { fromDisplayDistance, fromDisplayTemp, paceToSecPerKm, parseDuration, parsePace } from "@/lib/units";
import { CONDITIONS, FEELS, HUMIDITIES, RUN_TYPES, TERRAINS, TIMES_OF_DAY, values, WINDS } from "@/lib/options";
import type { UnitDistance, UnitTemp } from "@/lib/types";
import { numOrNull, oneOf, str, type ActionState } from "./helpers";

export async function saveRun(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  const ud = (oneOf(str(fd, "unit_distance"), ["mi", "km"] as const) ?? "mi") as UnitDistance;
  const ut = (oneOf(str(fd, "unit_temp"), ["F", "C"] as const) ?? "F") as UnitTemp;

  const run_date = str(fd, "run_date");
  const run_type = oneOf(str(fd, "run_type"), values(RUN_TYPES));
  const distance = numOrNull(fd, "distance");
  if (!run_date) return { error: "Choose a date." };
  if (!run_type) return { error: "Choose a run type." };
  if (!distance || distance <= 0 || distance > 200) return { error: "Enter a distance greater than 0." };

  const paceStr = str(fd, "pace");
  const pace = paceStr ? parsePace(paceStr) : null;
  if (paceStr && !pace) return { error: "Enter pace as minutes:seconds, e.g. 9:30." };
  const temp = numOrNull(fd, "temp");
  const feels = numOrNull(fd, "feels_like");

  const row = {
    run_date,
    run_type,
    terrain: oneOf(str(fd, "terrain"), values(TERRAINS)) ?? "road",
    planned_distance_km: Math.round(fromDisplayDistance(distance, ud) * 100) / 100,
    planned_pace_sec_per_km: pace ? paceToSecPerKm(pace, ud) : null,
    temp_c: temp == null ? null : Math.round(fromDisplayTemp(temp, ut) * 10) / 10,
    feels_like_c: feels == null ? null : Math.round(fromDisplayTemp(feels, ut) * 10) / 10,
    conditions: oneOf(str(fd, "conditions"), values(CONDITIONS)),
    wind: oneOf(str(fd, "wind"), values(WINDS)),
    humidity: oneOf(str(fd, "humidity"), values(HUMIDITIES)),
    time_of_day: oneOf(str(fd, "time_of_day"), values(TIMES_OF_DAY)),
    planned_shoe_id: str(fd, "planned_shoe_id"),
  };

  let runId = id;
  if (id) {
    const { error } = await supabase.from("runs").update(row).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase.from("runs").insert(row).select("id").single();
    if (error) return { error: error.message };
    runId = data.id;
  }
  revalidatePath("/", "layout");
  redirect(`/runs/${runId}`);
}

export async function completeRun(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  const ud = (oneOf(str(fd, "unit_distance"), ["mi", "km"] as const) ?? "mi") as UnitDistance;
  const distance = numOrNull(fd, "actual_distance");
  const durStr = str(fd, "actual_duration");
  const dur = durStr ? parseDuration(durStr) : null;
  if (!id) return { error: "Missing run." };
  if (!distance || distance <= 0) return { error: "Enter the distance you ran." };
  if (!dur || dur <= 0) return { error: "Enter your time as h:mm:ss or mm:ss (e.g. 52:30)." };

  const { error } = await supabase
    .from("runs")
    .update({
      status: "completed",
      actual_distance_km: Math.round(fromDisplayDistance(distance, ud) * 100) / 100,
      actual_duration_sec: dur,
      actual_shoe_id: str(fd, "actual_shoe_id"),
      feel: oneOf(str(fd, "feel"), values(FEELS)),
      notes: str(fd, "notes")?.slice(0, 1000) ?? null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Nice work! Run logged and shoe mileage updated." };
}

export async function reopenRun(id: string) {
  const { supabase } = await requireUser();
  await supabase
    .from("runs")
    .update({ status: "planned", actual_distance_km: null, actual_duration_sec: null, actual_shoe_id: null, feel: null, completed_at: null })
    .eq("id", id);
  revalidatePath("/", "layout");
}

export async function deleteRun(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("runs").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/runs");
}
