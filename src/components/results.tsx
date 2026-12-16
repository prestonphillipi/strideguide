"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Circle, Clock, Footprints, Gauge, Plus, RotateCcw } from "lucide-react";
import type { ClothingGroups } from "@/lib/engine/clothing";
import { CLOTHING_GROUP_LABELS, recommendClothing } from "@/lib/engine/clothing";
import { recommendFueling } from "@/lib/engine/fueling";
import { buildRoutine } from "@/lib/engine/recovery";
import { AREA_LABEL, type BodyArea, type RoutinePhase } from "@/lib/engine/exercises";
import { recommendShoe } from "@/lib/engine/shoes";
import type { Source } from "@/lib/engine/common";
import { SHOE_TYPES, labelOf } from "@/lib/options";
import type { Profile, RunContext, ShoeWithMileage } from "@/lib/types";
import { fmtDuration } from "@/lib/units";
import { ShoeMileage } from "./ShoeManager";
import { BodyIcon, ClothingIcon } from "./icons";
import { Badge, ProgressBar, RecList, WarningList, Why } from "./ui";

// ---------------- Shoes ----------------
export function ShoeResult({ ctx, profile, shoes }: { ctx: RunContext; profile: Profile; shoes: ShoeWithMileage[] }) {
  const rec = recommendShoe(ctx.runType, ctx.terrain, shoes, profile);
  return (
    <div className="space-y-4 animate-rise">
      <div className="card border-accent/30">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-white"><Footprints className="h-6 w-6" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Recommended</p>
            <p className="mt-0.5 font-display text-xl font-bold leading-snug">{rec.headline}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {rec.idealCategories.slice(0, 3).map((c, i) => (
                <Badge key={c} tone={i === 0 ? "accent" : "neutral"}>{labelOf(SHOE_TYPES, c)}</Badge>
              ))}
            </div>
          </div>
        </div>
        {rec.pick && (
          <div className="mt-4 rounded-xl bg-surface-2 p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-semibold">{rec.pick.nickname}</p>
              <span className="text-xs text-muted">{[rec.pick.brand, rec.pick.model].filter(Boolean).join(" ")}</span>
            </div>
            <ShoeMileage shoe={rec.pick} unit={profile.unit_distance} />
          </div>
        )}
        <div className="mt-4 space-y-2">
          {rec.reasons.map((r, i) => (
            <p key={i} className="text-sm text-muted">{r}</p>
          ))}
        </div>
      </div>
      {rec.alternatives.length > 0 && (
        <div className="card">
          <p className="section-title mb-3">Also works</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {rec.alternatives.map((s) => (
              <div key={s.id} className="rounded-xl bg-surface-2 p-3">
                <p className="mb-2 text-sm font-semibold">{s.nickname} <span className="font-normal text-muted">· {labelOf(SHOE_TYPES, s.shoe_type)}</span></p>
                <ShoeMileage shoe={s} unit={profile.unit_distance} />
              </div>
            ))}
          </div>
        </div>
      )}
      {rec.missingCategory && (
        <div className="card flex gap-3">
          <Plus className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div>
            <p className="font-semibold">{rec.pick ? "Ideal addition" : "Recommended category"}: {rec.missingCategory.label}</p>
            <p className="mt-1 text-sm text-muted">{rec.missingCategory.why}</p>
            {shoes.length === 0 && <Link href="/shoes" className="btn-secondary mt-3">Add your shoes</Link>}
          </div>
        </div>
      )}
      <WarningList warnings={rec.notes.map((t) => ({ level: "info" as const, text: t }))} />
    </div>
  );
}

// ---------------- Clothing ----------------
export function ClothingResult({ ctx, profile }: { ctx: RunContext; profile: Profile }) {
  const rec = recommendClothing(ctx, profile);
  if (!rec) {
    return <p className="card text-sm text-muted">Enter a temperature to see clothing recommendations.</p>;
  }
  const ut = profile.unit_temp;
  const show = (f: number) => (ut === "F" ? `${f}°F` : `${Math.round(((f - 32) * 5) / 9)}°C`);
  return (
    <div className="space-y-4 animate-rise">
      <WarningList warnings={rec.warnings.filter((w) => w.level === "danger")} />
      <div className="card grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Feels like</p>
          <p className="stat-num">{show(rec.baseTempF)}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Dress for</p>
          <p className="stat-num text-accent">{show(rec.dressForF)}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Conditions</p>
          <p className="stat-num">{rec.bandLabel}</p>
        </div>
        <div className="sm:col-span-3">
          <Why label="How we adjusted">{rec.adjustments.join(" · ")}. Runners heat up fast, so dress for warmer than it is.</Why>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {(Object.keys(rec.groups) as (keyof ClothingGroups)[]).map((k) => (
          <div key={k} className="card">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent"><ClothingIcon group={k} /></div>
              <p className="section-title">{CLOTHING_GROUP_LABELS[k]}</p>
            </div>
            <RecList items={rec.groups[k]} />
          </div>
        ))}
      </div>
      <WarningList warnings={rec.warnings.filter((w) => w.level !== "danger")} />
      <ul className="space-y-1 text-xs text-muted">
        {rec.tips.map((t) => <li key={t}>Tip: {t}</li>)}
      </ul>
    </div>
  );
}

// ---------------- Fueling ----------------
export function Sources({ sources, disclaimer }: { sources: Source[]; disclaimer?: string }) {
  return (
    <div className="card space-y-2 bg-surface-2/60">
      {disclaimer && <p className="text-sm font-semibold">{disclaimer}</p>}
      <details>
        <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-accent"><BookOpen className="h-3.5 w-3.5" /> Sources</summary>
        <ul className="mt-2 space-y-1.5 text-xs text-muted">
          {sources.map((s) => (
            <li key={s.label}>
              {s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">{s.label}</a> : s.label}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function FuelingResult({ ctx, profile }: { ctx: RunContext; profile: Profile }) {
  if (ctx.durationMin == null) return <p className="card text-sm text-muted">Enter a distance (or duration) to see fueling recommendations.</p>;
  const rec = recommendFueling(ctx, profile);
  const phases = [
    { key: "pre", title: "Pre-run", sub: "Meal timing, carbs & hydration", data: rec.pre },
    { key: "during", title: "During the run", sub: "Carbs per hour, fluids & electrolytes", data: rec.during },
    { key: "post", title: "Post-run", sub: "Protein, carbs & rehydration", data: rec.post },
  ] as const;
  return (
    <div className="space-y-4 animate-rise">
      <div className="card grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat icon={<Clock className="h-4 w-4" />} label="Duration" value={fmtDuration(rec.durationMin * 60)} />
        <Stat icon={<Gauge className="h-4 w-4" />} label="Carbs / hr" value={rec.during.carbsPerHour ? `${rec.during.carbsPerHour[0]}–${rec.during.carbsPerHour[1]} g` : "—"} />
        <Stat label="Gels to carry" value={rec.during.gels ? `${rec.during.gels[0]}–${rec.during.gels[1]}` : "0"} />
        <Stat label="Fluid / hr" value={rec.during.fluidPerHour ? `${rec.during.fluidPerHour[0]}–${rec.during.fluidPerHour[1]} ml` : "—"} />
      </div>
      <WarningList warnings={rec.warnings} />
      <div className="grid gap-4 lg:grid-cols-3">
        {phases.map((p, i) => (
          <div key={p.key} className="card flex flex-col">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white">{i + 1}</span>
              <div>
                <p className="section-title leading-tight">{p.title}</p>
                <p className="text-xs text-muted">{p.sub}</p>
              </div>
            </div>
            <RecList items={p.data.items} />
            {p.data.foods.length > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="label">Ideas{profile.dietary.length ? " (matched to your diet)" : ""}</p>
                <ul className="space-y-1 text-sm">
                  {p.data.foods.map((f) => <li key={f} className="flex gap-2"><span className="text-accent">•</span>{f}</li>)}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
      <Sources sources={rec.sources} disclaimer={rec.disclaimer} />
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted">{icon}{label}</p>
      <p className="mt-0.5 font-display text-2xl font-bold">{value}</p>
    </div>
  );
}

// ---------------- Recovery routine ----------------
export function RoutineResult({
  phase,
  ctx,
  sore,
  storageKey,
}: {
  phase: RoutinePhase;
  ctx: Pick<RunContext, "runType" | "durationMin">;
  sore: BodyArea[];
  storageKey?: string;
}) {
  const routine = buildRoutine({ phase, runType: ctx.runType, durationMin: ctx.durationMin, sore });
  const key = `sg-routine:${storageKey ?? "guide"}:${phase}:${routine.exercises.map((e) => e.id).join(",")}`;
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDone(Array.isArray(saved) ? saved : []);
    } catch {
      setDone([]);
    }
  }, [key]);
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    localStorage.setItem(key, JSON.stringify(next));
  };
  const doneCount = routine.exercises.filter((e) => done.includes(e.id)).length;
  const pct = (doneCount / routine.exercises.length) * 100;
  const remainingSec = routine.exercises.filter((e) => !done.includes(e.id)).reduce((s, e) => s + e.seconds, 0);

  return (
    <div className="space-y-4 animate-rise">
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-xl font-bold">{routine.title}</p>
            <p className="text-sm text-muted">{routine.summary}</p>
          </div>
          <div className="text-right">
            <p className="flex items-center justify-end gap-1 text-xs font-semibold uppercase tracking-wider text-muted"><Clock className="h-3.5 w-3.5" /> Total</p>
            <p className="font-display text-2xl font-bold">~{Math.round(routine.totalSec / 60)} min</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-muted">
            <span>{doneCount} of {routine.exercises.length} done</span>
            <span>{doneCount === routine.exercises.length ? "Routine complete! 🎉" : `~${Math.ceil(remainingSec / 60)} min left`}</span>
          </div>
          <ProgressBar pct={pct} tone={pct === 100 ? "good" : "accent"} label="Routine progress" />
        </div>
        {doneCount > 0 && (
          <button onClick={() => { setDone([]); localStorage.removeItem(key); }} className="btn-ghost mt-3 px-2 py-1 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        )}
      </div>
      {routine.notes.length > 0 && (
        <ul className="space-y-1.5 text-sm text-muted">{routine.notes.map((n) => <li key={n}>• {n}</li>)}</ul>
      )}
      <ol className="space-y-3">
        {routine.exercises.map((e) => {
          const isDone = done.includes(e.id);
          return (
            <li key={e.id} className={`card p-4 transition ${isDone ? "opacity-60" : ""} ${e.priority ? "border-accent/40" : ""}`}>
              <div className="flex gap-3">
                <button
                  onClick={() => toggle(e.id)}
                  className={`mt-0.5 shrink-0 transition ${isDone ? "text-good" : "text-muted hover:text-accent"}`}
                  aria-label={isDone ? `Mark ${e.name} not done` : `Mark ${e.name} done`}
                  aria-pressed={isDone}
                >
                  {isDone ? <CheckCircle2 className="h-6 w-6" /> : <Circle className="h-6 w-6" />}
                </button>
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <BodyIcon area={e.areas[0]} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`font-semibold ${isDone ? "line-through" : ""}`}>{e.name}</p>
                    {e.priority && <Badge tone="accent">Sore area</Badge>}
                  </div>
                  <p className="text-sm text-muted">
                    {e.muscles} · <span className="font-semibold text-ink">{e.dose}</span>
                  </p>
                  <details className="group mt-1.5">
                    <summary className="cursor-pointer list-none text-xs font-semibold text-accent [&::-webkit-details-marker]:hidden">How to do it ▾</summary>
                    <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted">
                      {e.steps.map((st) => <li key={st}>{st}</li>)}
                    </ol>
                    <p className="mt-2 text-sm"><span className="font-semibold">Benefit:</span> <span className="text-muted">{e.benefit}</span></p>
                  </details>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <WarningList warnings={routine.warnings} />
    </div>
  );
}

export function soreLabel(sore: BodyArea[]) {
  return sore.map((s) => AREA_LABEL[s]).join(", ");
}
