import type { Goal, Profile, Run, RunContext, ShoeWithMileage } from "../../types";
import { labelOf, RUN_TYPES, SHOE_TYPES } from "../../options";
import { fmtDistance, fmtDuration, fmtTemp } from "../../units";
import { durationMinutes, type RecItem, type Source, type Warning } from "../common";
import { CLOTHING_GROUP_LABELS, recommendClothing, type ClothingGroups } from "../clothing";
import { NUTRITION_DISCLAIMER, NUTRITION_SOURCES, recommendFueling } from "../fueling";
import { buildRoutine, RECOVERY_SAFETY } from "../recovery";
import { AREA_LABEL, type RoutinePhase } from "../exercises";
import { MILEAGE_GUIDELINE_NOTE, recommendShoe, wearStatus } from "../shoes";
import { extract, type Extracted } from "./extract";
import { matchIntent, type IntentId } from "./intents";

export interface AskData {
  profile: Profile;
  shoes: ShoeWithMileage[];
  upcomingRuns: Run[]; // planned, sorted by date ascending
  today: string; // YYYY-MM-DD in the user's local time
}

export type FollowupField = "temp" | "distance" | "runType" | "conditions";

export interface LinkRef {
  href: string;
  label: string;
}

export interface AnswerPayload {
  kind: "answer";
  intent: IntentId;
  title: string;
  summary: string;
  sections: { heading: string; items: RecItem[] }[];
  warnings: Warning[];
  context: string[];
  link?: LinkRef;
  sources?: Source[];
  disclaimer?: string;
}

export interface FollowupPayload {
  kind: "followup";
  intent: IntentId;
  prompt: string;
  fields: FollowupField[];
  carry: Extracted;
}

export interface FallbackPayload {
  kind: "fallback";
  text: string;
  links: LinkRef[];
}

export type AssistantPayload = AnswerPayload | FollowupPayload | FallbackPayload;

export const GUIDE_LINKS: LinkRef[] = [
  { href: "/guide/shoes", label: "Shoe guide" },
  { href: "/guide/clothing", label: "Clothing guide" },
  { href: "/guide/fueling", label: "Fueling guide" },
  { href: "/guide/recovery", label: "Recovery guide" },
];

const GOAL_KM: Partial<Record<Goal, number>> = { "5k": 5, "10k": 10, half: 21.0975, marathon: 42.195, ultra: 50 };

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function fmtDate(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

interface Resolved {
  ctx: RunContext;
  used: string[];
  run: Run | null;
}

/** Merge details from the question, a matching planned run, and the profile. */
export function resolveContext(ex: Extracted, data: AskData): Resolved {
  const { profile, upcomingRuns, today } = data;
  const used: string[] = [];
  let run: Run | null = null;

  if (ex.when) {
    const date = ex.when === "today" ? today : addDays(today, 1);
    run = upcomingRuns.find((r) => r.run_date === date && (!ex.runType || r.run_type === ex.runType)) ?? null;
  }
  if (!run && ex.runType) run = upcomingRuns.find((r) => r.run_type === ex.runType) ?? null;
  if (!run && !ex.runType && ex.distanceKm == null && ex.durationMin == null) {
    const soon = addDays(today, 7);
    run = upcomingRuns.find((r) => r.run_date <= soon) ?? null;
  }

  const u = profile.unit_distance;
  if (run) {
    used.push(
      `Your planned ${labelOf(RUN_TYPES, run.run_type).toLowerCase()} on ${fmtDate(run.run_date)} (${fmtDistance(Number(run.planned_distance_km), u)}${
        run.temp_c != null ? `, ${fmtTemp(Number(run.feels_like_c ?? run.temp_c), profile.unit_temp)}` : ""
      })`,
    );
  }

  const runType = ex.runType ?? run?.run_type ?? "easy";
  let distanceKm = ex.distanceKm ?? (run ? Number(run.planned_distance_km) : null);
  if (distanceKm == null && runType === "race" && profile.goal && GOAL_KM[profile.goal]) {
    distanceKm = GOAL_KM[profile.goal]!;
    used.push(`Your goal race distance from your profile (${fmtDistance(distanceKm, u)})`);
  }
  const pace = run?.planned_pace_sec_per_km ?? profile.typical_pace_sec_per_km ?? null;
  const durationMin = ex.durationMin ?? durationMinutes(distanceKm, pace);

  const ctx: RunContext = {
    runType,
    distanceKm,
    paceSecPerKm: pace,
    durationMin,
    terrain: ex.terrain ?? run?.terrain ?? profile.terrain ?? "road",
    tempC: ex.tempC ?? (run?.temp_c != null ? Number(run.temp_c) : null),
    feelsLikeC: ex.tempC != null ? null : run?.feels_like_c != null ? Number(run.feels_like_c) : null,
    conditions: ex.conditions ?? run?.conditions ?? null,
    wind: ex.wind ?? run?.wind ?? null,
    humidity: ex.humidity ?? run?.humidity ?? null,
    timeOfDay: ex.timeOfDay ?? run?.time_of_day ?? null,
  };
  if (pace && durationMin && ex.durationMin == null && distanceKm) {
    used.push(`Estimated duration ${fmtDuration(durationMin * 60)} from your pace`);
  } else if (!pace && durationMin && ex.durationMin == null) {
    used.push(`Estimated duration ${fmtDuration(durationMin * 60)} at a typical easy pace. Add your pace to your profile for a better estimate.`);
  }
  return { ctx, used, run };
}

function guideHref(base: string, r: Resolved): string {
  if (r.run) return `${base}?run=${r.run.id}`;
  const p = new URLSearchParams();
  p.set("type", r.ctx.runType);
  if (r.ctx.distanceKm) p.set("km", String(Math.round(r.ctx.distanceKm * 100) / 100));
  if (r.ctx.durationMin) p.set("min", String(r.ctx.durationMin));
  if (r.ctx.tempC != null) p.set("tc", String(Math.round(r.ctx.tempC * 10) / 10));
  if (r.ctx.conditions) p.set("cond", r.ctx.conditions);
  if (r.ctx.wind) p.set("wind", r.ctx.wind);
  if (r.ctx.humidity) p.set("hum", r.ctx.humidity);
  if (r.ctx.timeOfDay) p.set("tod", r.ctx.timeOfDay);
  if (r.ctx.terrain) p.set("terrain", r.ctx.terrain);
  return `${base}?${p.toString()}`;
}

/** Main entry: answer a question (optionally with follow-up values merged in). */
export function respond(
  text: string,
  data: AskData,
  opts: { intent?: IntentId; carry?: Extracted } = {},
): AssistantPayload {
  const ex: Extracted = { ...(opts.carry ?? {}), ...stripUndefined(extract(text, data.profile.unit_temp)) };
  const intent = opts.intent ?? matchIntent(text)?.id;

  if (!intent) {
    return {
      kind: "fallback",
      text:
        "I'm a rule-based assistant, so I can only answer questions about shoes, clothing, fueling and hydration, and recovery. I couldn't match that one. Try rephrasing, or use one of the guided tools:",
      links: GUIDE_LINKS,
    };
  }

  switch (intent) {
    case "help":
      return answer(intent, "Here's what I can help with", "I'm StrideGuide's rule-based assistant. I combine your profile, shoe rotation and planned runs with established running guidelines.", [
        {
          heading: "Try asking",
          items: [
            { title: "What shoes should I wear for my long run?", why: "Picks from your shoe rotation." },
            { title: "How should I dress for 35°F and windy?", why: "Head-to-toe layering with reasons." },
            { title: "How many gels for a 2-hour run?", why: "Carbs, fluids and electrolytes." },
            { title: "My calves are tight. What should I do?", why: "A routine built around your sore areas." },
          ],
        },
      ], [], [], undefined);
    case "pain":
      return answer(
        intent,
        "Pain is worth taking seriously",
        "I can't diagnose injuries. Muscle soreness that fades within a few days is normal after training, but pain is different.",
        [
          {
            heading: "General guidance",
            items: [
              { title: "Stop running if pain is sharp, worsening, or changes your stride", why: "Running through pain can turn a minor issue into a longer layoff." },
              { title: "See a qualified healthcare professional", why: "A doctor or physical therapist can assess persistent, localized or swelling-related pain." },
              { title: "For ordinary soreness, try gentle recovery", detail: "Ask me something like “my calves are sore” for a gentle mobility routine.", why: "Light movement helps normal post-run soreness." },
            ],
          },
        ],
        RECOVERY_SAFETY,
        [],
        { href: "/guide/recovery", label: "Open recovery guide" },
      );
    case "shoe_replace":
      return shoeReplace(data);
    case "shoe_rotation":
      return shoeRotation(data);
    case "sweat_rate":
      return sweatRate(data);
    case "caffeine":
      return caffeine(data);
  }

  const r = resolveContext(ex, data);

  switch (intent) {
    case "shoe_for_run": {
      if (!ex.runType && !r.run) {
        return { kind: "followup", intent, prompt: "What kind of run is this for?", fields: ["runType"], carry: ex };
      }
      const rec = recommendShoe(r.ctx.runType, r.ctx.terrain, data.shoes, data.profile);
      const items: RecItem[] = rec.reasons.map((why, i) => ({ title: i === 0 ? "Why this pick" : "About this category", why }));
      if (rec.alternatives.length) {
        items.push({ title: `Alternatives: ${rec.alternatives.map((s) => s.nickname).join(", ")}`, why: "These also fit this run type in your rotation." });
      }
      if (rec.missingCategory && !rec.pick) {
        items.push({ title: `Consider adding: ${rec.missingCategory.label}`, why: rec.missingCategory.why });
      }
      return answer(
        intent,
        rec.headline,
        `For a ${labelOf(RUN_TYPES, r.ctx.runType).toLowerCase()}${r.ctx.terrain === "trail" ? " on trails" : ""}, the best fit is: ${rec.idealCategories
          .slice(0, 2)
          .map((c) => labelOf(SHOE_TYPES, c).toLowerCase())
          .join(" or ")}.`,
        [{ heading: "Recommendation", items }],
        rec.notes.map((t) => ({ level: "info" as const, text: t })),
        r.used,
        { href: guideHref("/guide/shoes", r), label: "Open shoe guide" },
      );
    }
    case "what_to_wear": {
      if (r.ctx.tempC == null && r.ctx.feelsLikeC == null) {
        return {
          kind: "followup",
          intent,
          prompt: "What's the temperature (or feels-like temperature) for your run?",
          fields: ["temp", "conditions"],
          carry: ex,
        };
      }
      const rec = recommendClothing(r.ctx, data.profile)!;
      const sections = (Object.keys(rec.groups) as (keyof ClothingGroups)[])
        .filter((k) => rec.groups[k].length)
        .map((k) => ({ heading: CLOTHING_GROUP_LABELS[k], items: rec.groups[k] }));
      const tUnit = data.profile.unit_temp;
      const f2u = (f: number) => (tUnit === "F" ? `${f}°F` : `${Math.round(((f - 32) * 5) / 9)}°C`);
      return answer(
        intent,
        `${rec.bandLabel} conditions: dress like it's ${f2u(rec.dressForF)}`,
        `It feels like ${f2u(rec.baseTempF)}. Adjusted: ${rec.adjustments.join("; ")}.`,
        sections,
        rec.warnings,
        r.used,
        { href: guideHref("/guide/clothing", r), label: "Open clothing guide" },
      );
    }
    case "fuel_during":
    case "pre_run_meal":
    case "post_run_food":
    case "hydration": {
      if (r.ctx.durationMin == null) {
        return {
          kind: "followup",
          intent,
          prompt: "How far is the run? I'll estimate the duration from your pace.",
          fields: ["distance", "runType"],
          carry: ex,
        };
      }
      const rec = recommendFueling(r.ctx, data.profile);
      const durLabel = fmtDuration(rec.durationMin * 60);
      let title: string;
      let summary: string;
      let sections: AnswerPayload["sections"];
      if (intent === "fuel_during") {
        title = rec.during.needed && rec.during.gels
          ? `Bring about ${rec.during.gels[0]}–${rec.during.gels[1]} gels (+1 spare)`
          : rec.durationMin < 45
            ? "No fuel needed for this one"
            : "Fuel is optional for this run";
        summary = `For a run of about ${durLabel}.`;
        sections = [{ heading: "During the run", items: rec.during.items }];
        if (rec.during.foods.length) sections.push({ heading: "Fuel options", items: rec.during.foods.map((f) => ({ title: f, why: "" })) });
      } else if (intent === "pre_run_meal") {
        title = r.ctx.runType === "race" ? "Race-morning fueling plan" : "What to eat before your run";
        summary = `For a ${labelOf(RUN_TYPES, r.ctx.runType).toLowerCase()} of about ${durLabel}.`;
        sections = [
          { heading: "Before the run", items: rec.pre.items },
          { heading: "Food ideas", items: rec.pre.foods.map((f) => ({ title: f, why: "" })) },
        ];
        if (r.ctx.runType === "race") {
          sections[0].items.push({ title: "Nothing new on race day", why: "Stick with the foods and timing you've practiced before long runs." });
        }
      } else if (intent === "post_run_food") {
        title = "Refuel after your run";
        summary = `After a run of about ${durLabel}.`;
        sections = [
          { heading: "After the run", items: rec.post.items },
          { heading: "Meal ideas", items: rec.post.foods.map((f) => ({ title: f, why: "" })) },
        ];
      } else {
        const fp = rec.during.fluidPerHour;
        title = fp ? `Aim for about ${fp[0]}–${fp[1]} ml of fluid per hour` : "Hydrate before and after; carrying water is optional";
        summary = `For a run of about ${durLabel}${r.ctx.tempC != null ? ` at ${fmtTemp(r.ctx.tempC, data.profile.unit_temp)}` : ""}.`;
        sections = [
          { heading: "Before", items: rec.pre.items.filter((i) => i.title.toLowerCase().includes("hydrat")) },
          { heading: "During", items: rec.during.items.filter((i) => /fluid|water|electrolyte/i.test(i.title)) },
          { heading: "After", items: rec.post.items.filter((i) => /rehydrat|salt/i.test(i.title)) },
        ];
      }
      return answer(
        intent,
        title,
        summary,
        sections.filter((s) => s.items.length),
        rec.warnings,
        r.used,
        { href: guideHref("/guide/fueling", r), label: "Open fueling guide" },
        NUTRITION_SOURCES,
        NUTRITION_DISCLAIMER,
      );
    }
    case "recover_after":
    case "warmup":
    case "sore_area":
    case "rest_day": {
      const phase: RoutinePhase =
        intent === "warmup" ? "pre" : intent === "rest_day" ? "rest" : intent === "sore_area" && !/\bafter\b/i.test(text) ? "rest" : "post";
      const routine = buildRoutine({ phase, runType: r.ctx.runType, durationMin: r.ctx.durationMin, sore: ex.sore ?? [] });
      const title =
        intent === "sore_area" && ex.sore?.length
          ? `Gentle routine for sore ${ex.sore.map((s) => AREA_LABEL[s].toLowerCase()).join(" & ")}`
          : `${routine.title} (~${Math.round(routine.totalSec / 60)} min)`;
      const items = routine.exercises.map((e) => ({ title: `${e.name} · ${e.dose}`, detail: e.muscles, why: e.benefit }));
      const extra: AnswerPayload["sections"] = [];
      if (intent === "recover_after") {
        extra.push({
          heading: "Also helpful",
          items: [
            { title: "Refuel within about 2 hours", detail: "Protein + carbs. Ask “what should I eat after my run?”", why: "Nutrition supports muscle repair and restocks energy." },
            { title: "Prioritize sleep", why: "Most of your body's repair happens during sleep." },
            { title: "Keep the next day easy", why: "Easy running or rest after a long or hard day lets your body absorb the training." },
          ],
        });
      }
      return answer(
        intent,
        title,
        `${routine.summary} About ${Math.round(routine.totalSec / 60)} minutes total.`,
        [{ heading: "Exercises", items }, { heading: "Notes", items: routine.notes.map((n) => ({ title: n, why: "" })) }, ...extra],
        routine.warnings,
        r.used,
        { href: `/guide/recovery?phase=${phase}${ex.sore?.length ? `&sore=${ex.sore.join(",")}` : ""}&type=${r.ctx.runType}`, label: "Open routine with checklist" },
      );
    }
  }
  return { kind: "fallback", text: "I couldn't answer that one. Try a guided tool:", links: GUIDE_LINKS };
}

function answer(
  intent: IntentId,
  title: string,
  summary: string,
  sections: AnswerPayload["sections"],
  warnings: Warning[],
  context: string[],
  link?: LinkRef,
  sources?: Source[],
  disclaimer?: string,
): AnswerPayload {
  return { kind: "answer", intent, title, summary, sections, warnings, context, link, sources, disclaimer };
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

function shoeReplace(data: AskData): AnswerPayload {
  const u = data.profile.unit_distance;
  const active = data.shoes.filter((s) => s.status === "active");
  const items: RecItem[] = active.map((s) => {
    const w = wearStatus(s.total_km, s.lifespan_km);
    return {
      title: `${s.nickname}: ${fmtDistance(s.total_km, u, 0)} of ${fmtDistance(s.lifespan_km, u, 0)} (${Math.round(w.pct)}%)`,
      detail: w.label,
      why:
        w.status === "replace"
          ? "It's past its expected lifespan. Inspect the midsole and outsole and plan to replace it."
          : w.status === "plan"
            ? "It's getting close. Start shopping so the new pair has time to break in alongside it."
            : "Plenty of life left.",
    };
  });
  const due = active.filter((s) => wearStatus(s.total_km, s.lifespan_km).status !== "good");
  return answer(
    "shoe_replace",
    due.length ? `${due.length} pair${due.length > 1 ? "s" : ""} to keep an eye on` : active.length ? "Your rotation looks healthy" : "Most running shoes last about 300–500 miles",
    "Most running shoes last roughly 300–500 miles (480–800 km). Lighter racing shoes often last less; durable trainers can last more.",
    [
      ...(items.length ? [{ heading: "Your shoes", items }] : []),
      {
        heading: "Signs it's time",
        items: [
          { title: "Midsole feels flat or has deep creases", why: "Compressed foam absorbs less impact." },
          { title: "Outsole tread is worn smooth in spots", why: "Less grip and uneven wear can change how you land." },
          { title: "New aches that fade when you switch shoes", why: "Often a sign the cushioning is done." },
        ],
      },
    ],
    [{ level: "info", text: MILEAGE_GUIDELINE_NOTE }],
    active.length ? [] : ["Add your shoes on the Shoes page to track mileage automatically."],
    { href: "/shoes", label: "Open my shoes" },
  );
}

function shoeRotation(data: AskData): AnswerPayload {
  const types = new Set(data.shoes.filter((s) => s.status === "active").map((s) => s.shoe_type));
  const items: RecItem[] = [
    { title: "A daily trainer (or max-cushion shoe) for most miles", why: "Durable and comfortable for easy and long runs." },
    { title: "A lighter tempo or race shoe for workouts", why: "More responsive for faster running, and saves its foam for when it matters." },
    { title: "A trail shoe if you run off-road", why: "Grip and protection on uneven terrain." },
  ];
  const missing = (["daily_trainer", "tempo_speed"] as const).filter((t) => !types.has(t) && !(t === "daily_trainer" && types.has("max_cushion")));
  return answer(
    "shoe_rotation",
    "Rotating 2–3 pairs works well for most runners",
    "Rotating shoes lets you match the shoe to the workout and spreads wear across pairs.",
    [{ heading: "A simple rotation", items }],
    missing.length ? [{ level: "info", text: `Your rotation doesn't include a ${missing.map((m) => labelOf(SHOE_TYPES, m).toLowerCase()).join(" or ")} shoe yet.` }] : [],
    [],
    { href: "/shoes", label: "Manage my shoes" },
  );
}

function sweatRate(data: AskData): AnswerPayload {
  const rate = data.profile.sweat_rate_l_per_hr;
  return answer(
    "sweat_rate",
    rate ? `Your saved sweat rate: ${rate.toFixed(2)} L/hr` : "Find your sweat rate with a simple weigh-in test",
    "Sweat rate = (weight before − weight after + fluid drunk − urine) ÷ hours. 1 kg lost ≈ 1 L of sweat.",
    [
      {
        heading: "How to test",
        items: [
          { title: "Weigh yourself (minimal clothing) right before a 45–60 min run", why: "A run of 45 minutes or more gives a measurable change." },
          { title: "Track everything you drink during the run", why: "Fluid you drink would otherwise hide your losses." },
          { title: "Towel off and weigh yourself again right after", why: "Wet clothes and sweat on your skin skew the reading." },
          { title: "Repeat in different weather", why: "Sweat rate changes a lot with temperature and humidity." },
        ],
      },
    ],
    [],
    [],
    { href: "/tools/sweat-rate", label: "Open sweat-rate calculator" },
    NUTRITION_SOURCES.slice(1, 2),
  );
}

function caffeine(data: AskData): AnswerPayload {
  const tol = data.profile.caffeine_tolerance;
  const w = data.profile.weight_kg;
  const items: RecItem[] = [];
  if (tol === "none") {
    items.push({ title: "Skip it", why: "Your profile says you avoid caffeine. There's no need to start for running, since benefits are modest and side effects are common in new users." });
  } else {
    const perKg = tol === "low" ? 1.5 : 3;
    items.push({
      title: w ? `About ${Math.min(Math.round((w * perKg) / 10) * 10, 300)} mg, 45–60 min before` : `About ${perKg} mg per kg of body weight, 45–60 min before`,
      why: "Research shows performance benefits at 3–6 mg/kg; we stay at the conservative end. Lower doses may still help.",
    });
    items.push({ title: "Try it in training first", why: "Caffeine can upset your stomach or cause jitters. Never try it for the first time on race day." });
    items.push({ title: "Mind your total daily intake and sleep", why: "Too much caffeine, or caffeine late in the day, can hurt sleep and recovery." });
  }
  return answer("caffeine", "Caffeine before running", "Caffeine is one of the best-studied performance aids, but it's optional.", [{ heading: "Guidance", items }], [], tol ? [`Your caffeine tolerance: ${tol}`] : [], undefined, NUTRITION_SOURCES.slice(4), NUTRITION_DISCLAIMER);
}

/** Text form of a payload for storing in messages.content and history previews. */
export function payloadToText(p: AssistantPayload): string {
  if (p.kind === "followup") return p.prompt;
  if (p.kind === "fallback") return p.text;
  return `${p.title}. ${p.summary}`;
}

/** Contextual suggestions shown as chips. */
export function suggestQuestions(data: Pick<AskData, "shoes" | "upcomingRuns">): string[] {
  const base = [
    "What shoes should I wear for my long run?",
    "How should I dress for a cold morning run?",
    "How many energy gels should I bring?",
    "What should I eat before my race?",
    "How should I recover after a long run?",
    "When should I replace my running shoes?",
  ];
  const ctx: string[] = [];
  const next = data.upcomingRuns[0];
  if (next) {
    const label = labelOf(RUN_TYPES, next.run_type).toLowerCase();
    ctx.push(`What should I wear for my next ${label}?`);
    if (Number(next.planned_distance_km) >= 14) ctx.push(`How much fuel do I need for my ${label}?`);
  }
  if (data.shoes.some((s) => s.status === "active" && wearStatus(s.total_km, s.lifespan_km).status !== "good")) {
    ctx.unshift("Which of my shoes need replacing?");
  }
  return [...ctx, ...base].filter((q, i, a) => a.indexOf(q) === i).slice(0, 8);
}
