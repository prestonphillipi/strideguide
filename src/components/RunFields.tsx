"use client";
import { Clock } from "lucide-react";
import type { RunDraft } from "@/lib/draft";
import { CONDITIONS, HUMIDITIES, RUN_TYPES, SHOE_TYPES, TERRAINS, TIMES_OF_DAY, WINDS, labelOf } from "@/lib/options";
import type { ShoeWithMileage, UnitDistance, UnitTemp } from "@/lib/types";
import { fmtDuration, fromDisplayDistance, parsePace, paceToSecPerKm } from "@/lib/units";
import { ChipRadio, Field, Select } from "./ui";

export interface RunFieldsProps {
  draft: RunDraft;
  setDraft: (d: RunDraft) => void;
  ud: UnitDistance;
  ut: UnitTemp;
  shoes?: ShoeWithMileage[];
  show?: { date?: boolean; shoe?: boolean; weather?: boolean; distance?: boolean; durationOverride?: boolean };
  fallbackPace?: number | null;
}

export function RunFields({ draft, setDraft, ud, ut, shoes, show = {}, fallbackPace }: RunFieldsProps) {
  const s = { date: true, shoe: true, weather: true, distance: true, durationOverride: false, ...show };
  const set = <K extends keyof RunDraft>(k: K, v: RunDraft[K]) => setDraft({ ...draft, [k]: v });

  const dist = parseFloat(draft.distance);
  const paceSec = parsePace(draft.pace);
  const pacePerKm = paceSec ? paceToSecPerKm(paceSec, ud) : null;
  const estSec = dist > 0 && pacePerKm ? fromDisplayDistance(dist, ud) * pacePerKm : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {s.date && (
          <Field label="Date" htmlFor="run_date">
            <input id="run_date" name="run_date" type="date" className="input" value={draft.date} onChange={(e) => set("date", e.target.value)} required />
          </Field>
        )}
        <Field label="Terrain" htmlFor="terrain">
          <Select name="terrain" options={TERRAINS} value={draft.terrain} onChange={(v) => set("terrain", (v || "road") as RunDraft["terrain"])} placeholder={false} />
        </Field>
      </div>

      <Field label="Run type">
        <ChipRadio name="run_type" options={RUN_TYPES} value={draft.runType} onChange={(v) => set("runType", v as RunDraft["runType"])} />
      </Field>

      {s.distance && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Distance (${ud})`} htmlFor="distance">
            <input id="distance" name="distance" type="number" step="0.01" min={0} className="input" value={draft.distance} onChange={(e) => set("distance", e.target.value)} placeholder="6" required={s.date} />
          </Field>
          <Field label={`Expected pace (min/${ud})`} htmlFor="pace" hint="m:ss">
            <input id="pace" name="pace" className="input" value={draft.pace} onChange={(e) => set("pace", e.target.value)} placeholder="9:30" inputMode="numeric" />
          </Field>
          <div className="flex flex-col justify-end">
            <div className="flex items-center gap-2.5 rounded-xl bg-accent-soft px-3.5 py-2.5">
              <Clock className="h-4 w-4 text-accent" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Est. duration</p>
                <p className="font-display text-lg font-bold leading-tight">
                  {estSec ? fmtDuration(estSec) : dist > 0 && fallbackPace ? `~${fmtDuration(fromDisplayDistance(dist, ud) * fallbackPace)}` : "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {s.durationOverride && (
        <Field label="…or duration (minutes)" htmlFor="duration" hint="Use this if you'd rather enter time than distance." className="max-w-xs">
          <input id="duration" name="duration" type="number" min={0} className="input" value={draft.duration} onChange={(e) => set("duration", e.target.value)} placeholder="60" />
        </Field>
      )}

      {s.weather && (
        <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
          <p className="mb-3 text-sm font-bold">Weather (enter what the forecast says)</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Temperature (°${ut})`} htmlFor="temp">
              <input id="temp" name="temp" type="number" className="input" value={draft.temp} onChange={(e) => set("temp", e.target.value)} placeholder={ut === "F" ? "45" : "7"} />
            </Field>
            <Field label={`Feels like (°${ut}, optional)`} htmlFor="feels_like">
              <input id="feels_like" name="feels_like" type="number" className="input" value={draft.feelsLike} onChange={(e) => set("feelsLike", e.target.value)} />
            </Field>
          </div>
          <div className="mt-4 space-y-4">
            <Field label="Conditions">
              <ChipRadio name="conditions" options={CONDITIONS} value={draft.conditions} onChange={(v) => set("conditions", v as RunDraft["conditions"])} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Wind"><Select name="wind" options={WINDS} value={draft.wind} onChange={(v) => set("wind", v as RunDraft["wind"])} placeholder="—" /></Field>
              <Field label="Humidity"><Select name="humidity" options={HUMIDITIES} value={draft.humidity} onChange={(v) => set("humidity", v as RunDraft["humidity"])} placeholder="—" /></Field>
              <Field label="Time of day"><Select name="time_of_day" options={TIMES_OF_DAY} value={draft.timeOfDay} onChange={(v) => set("timeOfDay", v as RunDraft["timeOfDay"])} placeholder="—" /></Field>
            </div>
          </div>
        </div>
      )}

      {s.shoe && shoes && (
        <Field label="Shoes (optional)" htmlFor="planned_shoe_id" className="max-w-md">
          <Select
            name="planned_shoe_id"
            options={shoes.filter((x) => x.status === "active").map((x) => ({ value: x.id, label: `${x.nickname} · ${labelOf(SHOE_TYPES, x.shoe_type)}` }))}
            value={draft.shoeId}
            onChange={(v) => set("shoeId", v)}
            placeholder="Decide later"
          />
        </Field>
      )}
    </div>
  );
}
