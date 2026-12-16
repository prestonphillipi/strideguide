import type { RunType } from "../types";
import { isHardEffort, type Warning } from "./common";
import { AREA_LABEL, EXERCISES, type BodyArea, type Exercise, type RoutinePhase } from "./exercises";

export const RECOVERY_SAFETY: Warning[] = [
  {
    level: "caution",
    text: "Stretching and mobility should feel like mild tension, never pain. Stop any exercise that causes sharp pain.",
  },
  {
    level: "danger",
    text: "If pain is sharp, gets worse during or after running, causes limping, or lasts more than a few days, stop running and see a qualified healthcare professional. StrideGuide does not diagnose injuries.",
  },
];

export const PHASE_LABEL: Record<RoutinePhase, string> = {
  pre: "Pre-run warm-up",
  post: "Post-run cooldown",
  rest: "Rest-day mobility & strength",
};

const TRANSITION_SEC = 10;

export interface RoutineInput {
  phase: RoutinePhase;
  runType: RunType;
  durationMin: number | null;
  sore: BodyArea[];
}

export interface Routine {
  phase: RoutinePhase;
  title: string;
  summary: string;
  exercises: (Exercise & { priority: boolean })[];
  totalSec: number;
  notes: string[];
  warnings: Warning[];
}

const ids = (list: string[]) => list.map((id) => EXERCISES.find((e) => e.id === id)!).filter(Boolean);

export function buildRoutine({ phase, runType, durationMin, sore }: RoutineInput): Routine {
  const hard = isHardEffort(runType);
  const long = (durationMin ?? 0) >= 75 || runType === "long";
  const notes: string[] = [];
  let base: Exercise[];
  let summary: string;

  if (phase === "pre") {
    if (hard) {
      base = ids(["leg-swings-front", "leg-swings-side", "walking-lunges", "glute-bridges", "lateral-shuffles", "high-knees", "butt-kicks", "a-skips", "strides"]);
      summary = "A longer warm-up for faster running: mobility, then activation, drills and strides.";
      notes.push("Jog easily for 10–15 minutes before the drills and strides.");
    } else if (long) {
      base = ids(["leg-swings-front", "leg-swings-side", "walking-lunges", "glute-bridges", "ankle-pumps", "high-knees"]);
      summary = "A moderate warm-up to loosen up before a long effort.";
      notes.push("Start the run itself at a very easy pace for the first mile.");
    } else {
      base = ids(["leg-swings-front", "leg-swings-side", "walking-lunges", "glute-bridges", "ankle-pumps"]);
      summary = "A quick dynamic warm-up before an easy run.";
      notes.push("Easy runs can double as their own warm-up. Start slower than goal pace.");
    }
  } else if (phase === "post") {
    if (long || hard) {
      base = ids(["calf-stretch", "quad-stretch", "hamstring-stretch", "hip-flexor-stretch", "figure-four", "lateral-hip-stretch", "childs-pose", "toe-stretch"]);
      summary = "A fuller cooldown after a long or hard session.";
    } else {
      base = ids(["calf-stretch", "quad-stretch", "hamstring-stretch", "hip-flexor-stretch", "figure-four"]);
      summary = "A short cooldown to ease the main running muscles.";
    }
    notes.push("Walk or jog very easily for 5 minutes first, so your muscles are warm before stretching.");
  } else {
    base = ids(["roll-calves", "roll-quads", "roll-hams-glutes", "hip-90-90", "calf-raises", "clamshells", "sl-rdl", "side-plank", "dead-bug"]);
    summary = "Foam rolling and mobility, then running-specific strength work.";
    notes.push("Strength moves should feel challenging but controlled. Skip any that aggravate soreness.");
  }

  // Prioritize sore areas: add matching exercises from this phase, then sort them to the front.
  const soreSet = new Set(sore);
  if (soreSet.size) {
    const extra = EXERCISES.filter(
      (e) => e.phase === phase && !base.some((b) => b.id === e.id) && e.areas.some((a) => soreSet.has(a)) && e.id !== "strides",
    );
    // Don't add heavy strength work for sore areas on rest days.
    base = [...base, ...extra.filter((e) => e.kind !== "strength")];
    if (phase === "rest") {
      base = base.filter((e) => !(e.kind === "strength" && e.areas.some((a) => soreSet.has(a)) && e.areas.every((a) => soreSet.has(a) || a === "core")));
    }
    notes.unshift(
      `Prioritizing your ${sore.map((s) => AREA_LABEL[s].toLowerCase()).join(", ")}. Mild muscle soreness is normal after training; go gently.`,
    );
  }

  const exercises = base
    .map((e) => ({ ...e, priority: e.areas.some((a) => soreSet.has(a)) }))
    .sort((a, b) => {
      if (phase === "pre" && (a.id === "strides" || b.id === "strides")) return a.id === "strides" ? 1 : -1;
      return Number(b.priority) - Number(a.priority);
    });

  const totalSec = exercises.reduce((sum, e) => sum + e.seconds, 0) + Math.max(0, exercises.length - 1) * TRANSITION_SEC;

  return { phase, title: PHASE_LABEL[phase], summary, exercises, totalSec, notes, warnings: RECOVERY_SAFETY };
}
