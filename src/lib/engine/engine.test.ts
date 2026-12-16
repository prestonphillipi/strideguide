import { describe, expect, it } from "vitest";
import type { Profile, Run, RunContext, ShoeWithMileage } from "../types";
import { DEFAULT_PROFILE } from "../types";
import { fToC, miToKm, parsePace, paceToSecPerKm, estimateDurationSec, parseDuration } from "../units";
import { recommendShoe, wearStatus } from "./shoes";
import { recommendClothing } from "./clothing";
import { calcSweatRate, recommendFueling, filterFoods } from "./fueling";
import { buildRoutine } from "./recovery";
import { extract } from "./ask/extract";
import { matchIntent } from "./ask/intents";
import { respond, type AskData } from "./ask/respond";

const shoe = (over: Partial<ShoeWithMileage>): ShoeWithMileage => ({
  id: over.id ?? Math.random().toString(36).slice(2),
  user_id: "u",
  nickname: "Shoe",
  brand: null,
  model: null,
  shoe_type: "daily_trainer",
  starting_km: 0,
  lifespan_km: 644,
  purchase_date: null,
  status: "active",
  created_at: "",
  total_km: 100,
  completed_runs: 0,
  ...over,
});

const ctx = (over: Partial<RunContext>): RunContext => ({
  runType: "easy",
  distanceKm: 8,
  paceSecPerKm: 360,
  durationMin: 48,
  terrain: "road",
  tempC: 10,
  feelsLikeC: null,
  conditions: null,
  wind: null,
  humidity: null,
  timeOfDay: null,
  ...over,
});

const profile: Profile = {
  ...DEFAULT_PROFILE,
  id: "u",
  display_name: "Test",
  age: null,
  gender: null,
  height_cm: null,
  weight_kg: 70,
  weekly_distance_km: null,
  goal: "half",
  target_race_date: null,
  foot_strike: null,
  sweat_rate_updated_at: null,
  onboarded: true,
};

const rotation = [
  shoe({ id: "a", nickname: "Daily", shoe_type: "daily_trainer" }),
  shoe({ id: "b", nickname: "Cloud", shoe_type: "max_cushion" }),
  shoe({ id: "c", nickname: "Rocket", shoe_type: "racing_plate" }),
  shoe({ id: "d", nickname: "Zippy", shoe_type: "tempo_speed" }),
];

describe("units", () => {
  it("parses pace and duration", () => {
    expect(parsePace("8:30")).toBe(510);
    expect(parsePace("8:75")).toBeNull();
    expect(paceToSecPerKm(510, "mi")).toBe(317);
    expect(estimateDurationSec(10, 300)).toBe(3000);
    expect(parseDuration("1:05:00")).toBe(3900);
    expect(parseDuration("45")).toBe(2700);
  });
});

describe("shoes", () => {
  it("picks max cushion for a long run", () => {
    expect(recommendShoe("long", "road", rotation, profile).pick?.id).toBe("b");
  });
  it("picks tempo shoe for intervals and racer for race", () => {
    expect(recommendShoe("intervals", "road", rotation, profile).pick?.id).toBe("d");
    expect(recommendShoe("race", "road", rotation, profile).pick?.id).toBe("c");
  });
  it("recommends a trail category when no trail shoe is owned", () => {
    const r = recommendShoe("easy", "trail", rotation, profile);
    expect(r.pick).toBeNull();
    expect(r.missingCategory?.type).toBe("trail");
  });
  it("ignores retired shoes and deprioritizes worn ones", () => {
    const r = recommendShoe("long", "road", [
      shoe({ id: "old", shoe_type: "max_cushion", total_km: 900 }),
      shoe({ id: "ret", shoe_type: "max_cushion", status: "retired", total_km: 10 }),
      shoe({ id: "new", shoe_type: "daily_trainer", total_km: 50 }),
    ], profile);
    expect(r.pick?.id).toBe("new");
  });
  it("prefers stability for overpronators on easy days", () => {
    const r = recommendShoe("easy", "road", [...rotation, shoe({ id: "s", shoe_type: "stability" })], { pronation: "overpronation", arch_type: null });
    expect(r.pick?.id).toBe("s");
  });
  it("computes wear status", () => {
    expect(wearStatus(100, 644).status).toBe("good");
    expect(wearStatus(500, 644).status).toBe("plan");
    expect(wearStatus(700, 644).status).toBe("replace");
  });
});

describe("clothing", () => {
  it("returns null without a temperature", () => {
    expect(recommendClothing(ctx({ tempC: null }), profile)).toBeNull();
  });
  it("applies intensity and runs-cold adjustments", () => {
    const r = recommendClothing(ctx({ runType: "tempo", tempC: fToC(35) }), { thermal_tendency: "runs_cold" })!;
    expect(r.baseTempF).toBe(35);
    expect(r.dressForF).toBe(45);
    expect(r.groups.upper.length).toBeGreaterThan(0);
  });
  it("warns about thunderstorms, heat and extreme cold", () => {
    expect(recommendClothing(ctx({ conditions: "thunderstorm" }), profile)!.warnings.some((w) => w.level === "danger")).toBe(true);
    expect(recommendClothing(ctx({ tempC: fToC(95) }), profile)!.warnings.some((w) => w.level === "danger")).toBe(true);
    expect(recommendClothing(ctx({ tempC: fToC(-5) }), profile)!.warnings.some((w) => w.text.includes("frostbite"))).toBe(true);
  });
  it("adds visibility gear at night", () => {
    const r = recommendClothing(ctx({ timeOfDay: "night" }), profile)!;
    expect(r.groups.accessories.some((a) => a.title.toLowerCase().includes("headlamp"))).toBe(true);
  });
});

describe("fueling", () => {
  it("no fuel for short runs", () => {
    const r = recommendFueling(ctx({ durationMin: 30 }), profile);
    expect(r.during.needed).toBe(false);
  });
  it("30–60 g/hr for a 2-hour run", () => {
    const r = recommendFueling(ctx({ runType: "long", durationMin: 120 }), profile);
    expect(r.during.carbsPerHour).toEqual([30, 60]);
    expect(r.during.gels![0]).toBeGreaterThanOrEqual(1);
  });
  it("up to 90 g/hr for very long runs, lower if sensitive stomach", () => {
    expect(recommendFueling(ctx({ durationMin: 200 }), profile).during.carbsPerHour).toEqual([60, 90]);
    expect(recommendFueling(ctx({ durationMin: 200 }), { ...profile, stomach_sensitivity: "high" }).during.carbsPerHour).toEqual([45, 60]);
  });
  it("never recommends more fluid than the saved sweat rate", () => {
    const r = recommendFueling(ctx({ durationMin: 90 }), { ...profile, sweat_rate_l_per_hr: 0.6 });
    expect(r.during.fluidPerHour![1]).toBeLessThanOrEqual(600);
  });
  it("filters foods by diet", () => {
    const vegan = filterFoods(
      [{ name: "honey", animal: true }, { name: "banana" }, { name: "milk", dairy: true }],
      ["vegan"],
    );
    expect(vegan).toEqual(["banana"]);
  });
  it("calculates sweat rate", () => {
    const r = calcSweatRate({ preKg: 70, postKg: 69, fluidL: 0.5, urineL: 0, durationMin: 60 })!;
    expect(r.lPerHr).toBe(1.5);
    expect(r.flags.length).toBe(0);
  });
});

describe("recovery", () => {
  it("builds a longer warm-up for intervals with strides last", () => {
    const r = buildRoutine({ phase: "pre", runType: "intervals", durationMin: 50, sore: [] });
    expect(r.exercises.at(-1)?.id).toBe("strides");
    expect(r.totalSec).toBeGreaterThan(600);
  });
  it("prioritizes sore areas", () => {
    const r = buildRoutine({ phase: "post", runType: "easy", durationMin: 30, sore: ["feet"] });
    expect(r.exercises[0].areas).toContain("feet");
  });
});

describe("ask: extract & intents", () => {
  it("extracts details", () => {
    const e = extract("What should I wear for a 10 mile long run at 35 degrees and windy tomorrow morning?", "F");
    expect(e.distanceKm).toBeCloseTo(miToKm(10));
    expect(Math.round(e.tempC!)).toBe(Math.round(fToC(35)));
    expect(e.runType).toBe("long");
    expect(e.wind).toBe("breezy");
    expect(e.when).toBe("tomorrow");
    expect(e.timeOfDay).toBe("dawn");
  });
  it("matches the suggested questions", () => {
    expect(matchIntent("What shoes should I wear for my long run?")?.id).toBe("shoe_for_run");
    expect(matchIntent("How should I dress for a cold morning run?")?.id).toBe("what_to_wear");
    expect(matchIntent("How many energy gels should I bring?")?.id).toBe("fuel_during");
    expect(matchIntent("What should I eat before my race?")?.id).toBe("pre_run_meal");
    expect(matchIntent("How should I recover after a long run?")?.id).toBe("recover_after");
    expect(matchIntent("When should I replace my running shoes?")?.id).toBe("shoe_replace");
    expect(matchIntent("Which of my shoes need replacing?")?.id).toBe("shoe_replace");
    expect(matchIntent("My calves are tight")?.id).toBe("sore_area");
    expect(matchIntent("What should I eat after my run?")?.id).toBe("post_run_food");
  });
  it("falls back for unrelated questions", () => {
    expect(matchIntent("What is the capital of France?")).toBeNull();
  });
});

describe("ask: respond", () => {
  const longRun: Run = {
    id: "r1",
    user_id: "u",
    run_date: "2026-12-16",
    run_type: "long",
    terrain: "road",
    planned_distance_km: 20,
    planned_pace_sec_per_km: 360,
    temp_c: 2,
    feels_like_c: null,
    conditions: "cloudy",
    wind: "calm",
    humidity: "low",
    time_of_day: "dawn",
    planned_shoe_id: null,
    status: "planned",
    actual_distance_km: null,
    actual_duration_sec: null,
    actual_shoe_id: null,
    feel: null,
    notes: null,
    completed_at: null,
    created_at: "",
  };
  const data: AskData = { profile, shoes: rotation, upcomingRuns: [longRun], today: "2026-12-15" };

  it("uses the planned long run for shoes", () => {
    const p = respond("What shoes should I wear for my long run?", data);
    expect(p.kind).toBe("answer");
    if (p.kind === "answer") expect(p.title).toContain("Cloud");
  });
  it("asks a follow-up when temperature is missing", () => {
    const p = respond("How should I dress for a cold morning run?", { ...data, upcomingRuns: [] });
    expect(p.kind).toBe("followup");
    if (p.kind === "followup") {
      const p2 = respond("Temperature: 30°F", { ...data, upcomingRuns: [] }, { intent: p.intent, carry: { ...p.carry, tempC: fToC(30) } });
      expect(p2.kind).toBe("answer");
    }
  });
  it("uses the goal distance for race-day fueling", () => {
    const p = respond("What should I eat before my race?", { ...data, upcomingRuns: [] });
    expect(p.kind).toBe("answer");
    if (p.kind === "answer") expect(p.context.join(" ")).toContain("goal race distance");
  });
  it("answers gels from the planned long run", () => {
    const p = respond("How many energy gels should I bring?", data);
    expect(p.kind).toBe("answer");
    if (p.kind === "answer") expect(p.title).toMatch(/gels/);
  });
  it("returns fallback for unknown questions", () => {
    expect(respond("Tell me a joke about cats", data).kind).toBe("fallback");
  });
});
