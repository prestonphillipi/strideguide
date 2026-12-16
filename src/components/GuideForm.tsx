"use client";
import { useMemo, useState } from "react";
import { CalendarClock, SlidersHorizontal } from "lucide-react";
import { draftToContext, runToDraft, type RunDraft } from "@/lib/draft";
import { SORE_AREAS, type BodyArea, type RoutinePhase } from "@/lib/engine/exercises";
import { RUN_TYPES, labelOf } from "@/lib/options";
import type { Profile, Run, ShoeWithMileage } from "@/lib/types";
import { fmtDistance } from "@/lib/units";
import { RunFields } from "./RunFields";
import { ClothingResult, FuelingResult, RoutineResult, ShoeResult } from "./results";
import { ChipCheckbox, ChipRadio, Field, Select } from "./ui";

export type GuideKind = "shoes" | "clothing" | "fueling" | "recovery";

export function GuideForm({
  kind,
  profile,
  shoes,
  upcoming,
  initialDraft,
  initialRunId,
  initialPhase = "post",
  initialSore = [],
}: {
  kind: GuideKind;
  profile: Profile;
  shoes: ShoeWithMileage[];
  upcoming: Run[];
  initialDraft: RunDraft;
  initialRunId?: string;
  initialPhase?: RoutinePhase;
  initialSore?: BodyArea[];
}) {
  const ud = profile.unit_distance;
  const ut = profile.unit_temp;
  const [draft, setDraft] = useState(initialDraft);
  const [runId, setRunId] = useState(initialRunId ?? "");
  const [phase, setPhase] = useState<RoutinePhase>(initialPhase);
  const [sore, setSore] = useState<BodyArea[]>(initialSore);

  const ctx = useMemo(() => draftToContext(draft, ud, ut, profile.typical_pace_sec_per_km), [draft, ud, ut, profile.typical_pace_sec_per_km]);

  const pickRun = (id: string) => {
    setRunId(id);
    const r = upcoming.find((x) => x.id === id);
    if (r) setDraft(runToDraft(r, ud, ut));
  };

  const show = {
    shoes: { date: false, shoe: false, weather: false, distance: false },
    clothing: { date: false, shoe: false, weather: true, distance: true },
    fueling: { date: false, shoe: false, weather: true, distance: true, durationOverride: true },
    recovery: { date: false, shoe: false, weather: false, distance: true, durationOverride: true },
  }[kind];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
      <div className="card space-y-5 lg:sticky lg:top-6">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-accent" />
          <p className="section-title">Your run</p>
        </div>
        {upcoming.length > 0 && (
          <Field label="Use a planned run">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 shrink-0 text-muted" />
              <Select
                options={upcoming.map((r) => ({
                  value: r.id,
                  label: `${new Date(r.run_date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${labelOf(RUN_TYPES, r.run_type)} · ${fmtDistance(r.planned_distance_km, ud)}`,
                }))}
                value={runId}
                onChange={pickRun}
                placeholder="Enter details manually"
              />
            </div>
          </Field>
        )}
        {kind === "recovery" && (
          <>
            <Field label="Routine">
              <ChipRadio
                name="phase"
                options={[{ value: "pre", label: "Pre-run" }, { value: "post", label: "Post-run" }, { value: "rest", label: "Rest day" }]}
                value={phase}
                onChange={(v) => setPhase(v as RoutinePhase)}
              />
            </Field>
            <Field label="Sore or tight areas">
              <ChipCheckbox name="sore" options={SORE_AREAS} values={sore} onChange={(v) => setSore(v as BodyArea[])} />
            </Field>
          </>
        )}
        <RunFields draft={draft} setDraft={(d) => { setDraft(d); }} ud={ud} ut={ut} show={show} fallbackPace={profile.typical_pace_sec_per_km} />
        <p className="text-xs text-muted">Recommendations update instantly. Nothing is saved unless you plan the run on the Runs page.</p>
      </div>

      <div className="min-w-0">
        {kind === "shoes" && <ShoeResult ctx={ctx} profile={profile} shoes={shoes} />}
        {kind === "clothing" && <ClothingResult ctx={ctx} profile={profile} />}
        {kind === "fueling" && <FuelingResult ctx={ctx} profile={profile} />}
        {kind === "recovery" && <RoutineResult phase={phase} ctx={ctx} sore={sore} />}
      </div>
    </div>
  );
}
