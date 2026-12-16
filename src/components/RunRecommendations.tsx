"use client";
import { useState } from "react";
import { Footprints, HeartPulse, Shirt, UtensilsCrossed } from "lucide-react";
import type { Profile, RunContext, ShoeWithMileage } from "@/lib/types";
import { SORE_AREAS, type BodyArea, type RoutinePhase } from "@/lib/engine/exercises";
import { ClothingResult, FuelingResult, RoutineResult, ShoeResult } from "./results";
import { ChipCheckbox, ChipRadio } from "./ui";

const TABS = [
  { id: "shoes", label: "Shoes", icon: Footprints },
  { id: "clothing", label: "Clothing", icon: Shirt },
  { id: "fueling", label: "Fueling", icon: UtensilsCrossed },
  { id: "recovery", label: "Recovery", icon: HeartPulse },
] as const;

export function RunRecommendations({
  ctx,
  profile,
  shoes,
  runId,
  completed,
}: {
  ctx: RunContext;
  profile: Profile;
  shoes: ShoeWithMileage[];
  runId: string;
  completed: boolean;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(completed ? "recovery" : "shoes");
  const [phase, setPhase] = useState<RoutinePhase>(completed ? "post" : "pre");
  const [sore, setSore] = useState<BodyArea[]>([]);
  return (
    <div>
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              tab === id ? "bg-accent text-white shadow" : "text-muted hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {tab === "shoes" && <ShoeResult ctx={ctx} profile={profile} shoes={shoes} />}
      {tab === "clothing" && <ClothingResult ctx={ctx} profile={profile} />}
      {tab === "fueling" && <FuelingResult ctx={ctx} profile={profile} />}
      {tab === "recovery" && (
        <div className="space-y-4">
          <div className="card space-y-4">
            <ChipRadio
              name="phase"
              options={[{ value: "pre", label: "Pre-run warm-up" }, { value: "post", label: "Post-run cooldown" }, { value: "rest", label: "Rest day" }]}
              value={phase}
              onChange={(v) => setPhase(v as RoutinePhase)}
            />
            <div>
              <p className="label">Anything sore or tight?</p>
              <ChipCheckbox name="sore" options={SORE_AREAS} values={sore} onChange={(v) => setSore(v as BodyArea[])} />
            </div>
          </div>
          <RoutineResult phase={phase} ctx={ctx} sore={sore} storageKey={runId} />
        </div>
      )}
    </div>
  );
}
