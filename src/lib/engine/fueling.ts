import type { Dietary, RunContext, RunnerProfile } from "../types";
import { cToF } from "../units";
import { isHardEffort, type RecItem, type Source, type Warning } from "./common";

export const NUTRITION_DISCLAIMER =
  "General guidance, not medical advice. Needs vary from person to person. Practice your fueling in training, and talk to a doctor or registered dietitian if you have a medical condition.";

export const NUTRITION_SOURCES: Source[] = [
  {
    label: "Thomas, Erdman & Burke (2016). ACSM / Academy of Nutrition and Dietetics / Dietitians of Canada Joint Position Statement: Nutrition and Athletic Performance. Med Sci Sports Exerc 48(3).",
    url: "https://pubmed.ncbi.nlm.nih.gov/26891166/",
  },
  {
    label: "Sawka et al. (2007). ACSM Position Stand: Exercise and Fluid Replacement. Med Sci Sports Exerc 39(2).",
    url: "https://pubmed.ncbi.nlm.nih.gov/17277604/",
  },
  {
    label: "Jeukendrup (2014). A step towards personalized sports nutrition: carbohydrate intake during exercise. Sports Med 44(Suppl 1).",
    url: "https://pubmed.ncbi.nlm.nih.gov/24791914/",
  },
  {
    label: "Kerksick et al. (2017). ISSN Position Stand: Nutrient Timing. J Int Soc Sports Nutr 14:33.",
    url: "https://pubmed.ncbi.nlm.nih.gov/28919842/",
  },
  {
    label: "Guest et al. (2021). ISSN Position Stand: Caffeine and Exercise Performance. J Int Soc Sports Nutr 18:1.",
    url: "https://pubmed.ncbi.nlm.nih.gov/33388079/",
  },
];

const DEFAULT_WEIGHT_KG = 70;

// ---------------- Food library (filtered by diet) ----------------
interface Food {
  name: string;
  carbs?: number;
  protein?: number;
  meat?: boolean; // not vegetarian/vegan
  animal?: boolean; // contains egg/honey/etc. (not vegan)
  dairy?: boolean;
  gluten?: boolean;
}

const PRE_FOODS: Food[] = [
  { name: "Oatmeal with banana and maple syrup", carbs: 60 },
  { name: "Bagel with jam", carbs: 60, gluten: true },
  { name: "Toast with peanut butter and honey", carbs: 45, gluten: true, animal: true },
  { name: "Rice cakes with nut butter and banana", carbs: 45 },
  { name: "Greek yogurt with granola and berries", carbs: 50, dairy: true, animal: true },
  { name: "White rice with a little salt and a banana", carbs: 70 },
  { name: "Banana or a handful of dates (quick snack)", carbs: 27 },
  { name: "Applesauce pouch (quick snack)", carbs: 20 },
];

const DURING_FOODS: Food[] = [
  { name: "Energy gel (≈ 20–25 g carbs)", carbs: 25 },
  { name: "Energy chews (3 pieces ≈ 24 g)", carbs: 24 },
  { name: "Sports drink, 500 ml (≈ 30 g)", carbs: 30 },
  { name: "Banana (≈ 27 g)", carbs: 27 },
  { name: "Dates, 2–3 (≈ 30 g)", carbs: 30 },
  { name: "Honey waffle (≈ 20 g)", carbs: 20, animal: true, gluten: true },
  { name: "Pretzels, small bag (≈ 25 g)", carbs: 25, gluten: true },
];

const POST_MEALS: Food[] = [
  { name: "Chocolate milk + a banana", carbs: 60, protein: 16, dairy: true, animal: true },
  { name: "Turkey or chicken wrap with veggies", carbs: 45, protein: 30, meat: true, gluten: true },
  { name: "Rice bowl with salmon, vegetables and avocado", carbs: 60, protein: 30, meat: true },
  { name: "Tofu stir-fry with rice", carbs: 60, protein: 25 },
  { name: "Lentil or bean burrito bowl", carbs: 65, protein: 22 },
  { name: "Greek yogurt parfait with fruit and granola", carbs: 50, protein: 20, dairy: true, animal: true },
  { name: "Eggs on toast with fruit", carbs: 40, protein: 20, animal: true, gluten: true },
  { name: "Smoothie: soy milk, banana, oats, pea-protein powder", carbs: 55, protein: 25 },
  { name: "Quinoa salad with chickpeas and feta", carbs: 50, protein: 20, dairy: true },
];

export function filterFoods(foods: Food[], dietary: Dietary[]): string[] {
  return foods
    .filter((f) => {
      if (dietary.includes("vegan") && (f.meat || f.animal || f.dairy)) return false;
      if (dietary.includes("vegetarian") && f.meat) return false;
      if (dietary.includes("gluten_free") && f.gluten) return false;
      if (dietary.includes("dairy_free") && f.dairy) return false;
      return true;
    })
    .map((f) => f.name);
}

const round5 = (n: number) => Math.round(n / 5) * 5;
const round10 = (n: number) => Math.round(n / 10) * 10;
const round50 = (n: number) => Math.round(n / 50) * 50;

export interface FuelPhase {
  items: RecItem[];
  foods: string[];
}

export interface FuelingResult {
  durationMin: number;
  weightKg: number;
  weightAssumed: boolean;
  pre: FuelPhase;
  during: FuelPhase & {
    needed: boolean;
    carbsPerHour: [number, number] | null;
    gels: [number, number] | null;
    fluidPerHour: [number, number] | null;
  };
  post: FuelPhase;
  warnings: Warning[];
  sources: Source[];
  disclaimer: string;
}

export function fluidRangePerHour(
  ctx: Pick<RunContext, "tempC" | "humidity">,
  profile: Pick<RunnerProfile, "sweat_level" | "sweat_rate_l_per_hr">,
): { range: [number, number]; basis: string } {
  const tempF = ctx.tempC == null ? 60 : cToF(ctx.tempC);
  if (profile.sweat_rate_l_per_hr && profile.sweat_rate_l_per_hr > 0) {
    // Replace roughly half to most of your measured losses. Never more than you lose.
    const rate = profile.sweat_rate_l_per_hr * 1000;
    let lo = round50(rate * 0.5);
    let hi = round50(rate * 0.8);
    hi = Math.min(hi, 1000, round50(rate));
    lo = Math.max(250, Math.min(lo, hi - 100));
    return { range: [lo, hi], basis: `based on your saved sweat rate of ${profile.sweat_rate_l_per_hr.toFixed(2)} L/hr` };
  }
  let lo = 400;
  let hi = 600;
  if (profile.sweat_level === "heavy" || tempF >= 75 || ctx.humidity === "high") {
    lo = 500;
    hi = 800;
  } else if (profile.sweat_level === "light" && tempF < 55) {
    lo = 300;
    hi = 500;
  }
  return { range: [lo, hi], basis: "from general guidelines (400–800 ml/hr), adjusted for heat and how much you sweat" };
}

export function recommendFueling(ctx: RunContext, profile: RunnerProfile): FuelingResult {
  const durationMin = ctx.durationMin ?? 45;
  const weightAssumed = !profile.weight_kg;
  const w = profile.weight_kg ?? DEFAULT_WEIGHT_KG;
  const hard = isHardEffort(ctx.runType);
  const race = ctx.runType === "race";
  const sensitive = profile.stomach_sensitivity === "high";
  const dietary = profile.dietary ?? [];
  const tempF = ctx.tempC == null ? 60 : cToF(ctx.tempC);
  const hot = tempF >= 75 || ctx.humidity === "high";

  // ---------------- PRE-RUN ----------------
  const pre: RecItem[] = [];
  if (durationMin < 60 && !hard) {
    pre.push({
      title: "A small snack is optional",
      detail: "If you're hungry, have about 15–30 g of easy carbs 30–60 minutes before.",
      why: "Short, easy runs are fueled mostly by the energy already stored in your muscles. Many runners do them comfortably before breakfast.",
    });
  } else {
    const maxPerKg = durationMin >= 150 || race ? 3 : 2;
    pre.push({
      title: `Carbohydrate meal: about ${round10(w * 1)}–${round10(w * maxPerKg)} g carbs`,
      detail: `Eat about 1 g/kg about 1 hour before, or up to ~${maxPerKg} g/kg if eating 2–4 hours before.`,
      why: "Guidelines suggest 1–4 g of carbs per kg of body weight in the 1–4 hours before longer or harder exercise, to top up energy stores. Eat larger meals earlier and smaller ones closer to the start.",
    });
    pre.push({
      title: "Keep it low in fat, fiber and protein",
      why: "These digest slowly and are the most common cause of stomach upset during runs.",
    });
  }
  pre.push({
    title: `Pre-hydrate: about ${round50(w * 5)}–${round50(w * 7)} ml water ~4 hours before`,
    detail: "Then sip to thirst. Pale-yellow urine is a good sign you're hydrated.",
    why: "ACSM recommends about 5–7 ml per kg a few hours before exercise, so your body has time to absorb it and pass any excess.",
  });
  if (sensitive) {
    pre.push({
      title: "Sensitive stomach: eat earlier and stick with foods you know",
      detail: "Allow 2–3 hours after a full meal. Choose bland, familiar, low-fiber foods.",
      why: "More time to digest and familiar foods reduce the chance of GI distress.",
    });
  }
  if ((hard || durationMin >= 75) && profile.caffeine_tolerance && profile.caffeine_tolerance !== "none") {
    const perKg = profile.caffeine_tolerance === "low" ? 1.5 : 3;
    const mg = Math.min(round10(w * perKg), 300);
    pre.push({
      title: `Optional caffeine: about ${mg} mg ~45–60 minutes before`,
      detail: profile.caffeine_tolerance === "low" ? "Roughly half a cup of coffee, since you have a low tolerance." : "Roughly one to two cups of coffee.",
      why: "Research shows benefits at about 3–6 mg/kg. We stay at the conservative end. Only use caffeine if you've tried it in training, and skip it if it upsets your stomach or sleep.",
    });
  }

  // ---------------- DURING ----------------
  const during: RecItem[] = [];
  let needed = false;
  let carbsPerHour: [number, number] | null = null;
  let gels: [number, number] | null = null;
  let fluidPerHour: [number, number] | null = null;

  if (durationMin < 45) {
    during.push({
      title: "No fuel needed",
      why: "Your stored energy easily covers runs under about 45 minutes.",
    });
  } else if (durationMin < 75) {
    carbsPerHour = [0, 30];
    during.push({
      title: hard ? "Optional: a little sports drink or a carb mouth rinse" : "Fuel is optional",
      detail: "Up to about 30 g of carbs if you want it.",
      why: "For 45–75 minute efforts, research shows small amounts of carbs (or even swishing a sports drink) can help hard efforts. It isn't necessary for easy runs.",
    });
  } else {
    needed = true;
    if (durationMin <= 150) carbsPerHour = sensitive ? [30, 45] : [30, 60];
    else carbsPerHour = sensitive || profile.experience_level === "beginner" ? [45, 60] : [60, 90];
    const fuelHours = Math.max(0.5, (durationMin - 30) / 60);
    gels = [Math.max(1, Math.round((carbsPerHour[0] * fuelHours) / 25)), Math.max(1, Math.round((carbsPerHour[1] * fuelHours) / 25))];
    during.push({
      title: `Carbs: about ${carbsPerHour[0]}–${carbsPerHour[1]} g per hour`,
      detail:
        durationMin > 150 && carbsPerHour[1] >= 90
          ? "The higher end (up to 90 g/hr) needs practice. Train your gut on long runs first."
          : undefined,
      why: "Runs longer than about 75 minutes start draining your carbohydrate stores. Guidelines suggest about 30–60 g/hr for 1–2.5 hours and up to about 90 g/hr for longer efforts, if your gut is trained.",
    });
    during.push({
      title: `Bring about ${gels[0]}–${gels[1]} gels (or equivalent) + 1 spare`,
      detail: "Start around 30–45 minutes in, then take something every 20–40 minutes.",
      why: "Small, frequent doses are easier on your stomach and keep energy steady. Starting early helps you avoid a late-run 'bonk'.",
    });
    if (sensitive) {
      during.push({
        title: "Go gradual: start at the low end and practice",
        why: "With a sensitive stomach, building tolerance in training reduces cramping and nausea on race day.",
      });
    }
  }

  // Fluids
  const { range, basis } = fluidRangePerHour(ctx, profile);
  if (durationMin >= 45 || (hot && durationMin >= 30)) {
    fluidPerHour = range;
    during.push({
      title: `Fluids: about ${range[0]}–${range[1]} ml per hour`,
      detail: `${Math.round(range[0] / 30)}–${Math.round(range[1] / 30)} fl oz per hour, ${basis}. Sip regularly, guided by thirst.`,
      why: "The goal is to limit fluid loss to under about 2% of body weight without drinking more than you sweat. Over-drinking can cause hyponatremia (dangerously low blood sodium).",
    });
  } else {
    during.push({
      title: "Water before and after is usually enough",
      why: "For short runs in mild weather, most runners don't need to carry fluids.",
    });
  }

  // Electrolytes
  if (durationMin >= 90 || (profile.sweat_level === "heavy" && durationMin >= 60) || (hot && durationMin >= 60)) {
    during.push({
      title: "Add electrolytes (sodium)",
      detail: "Use a sports drink or electrolyte tabs. Many runners use about 300–600 mg sodium per hour on long or hot runs.",
      why: "You lose sodium in sweat. Replacing some of it helps you hold onto fluid and lowers the risk of hyponatremia on long efforts.",
    });
  }

  // ---------------- POST ----------------
  const post: RecItem[] = [];
  const pLo = round5(w * 0.25);
  const pHi = round5(w * 0.3);
  post.push({
    title: `Protein: about ${pLo}–${pHi} g within ~2 hours`,
    why: "About 0.25–0.3 g of protein per kg (roughly 20–30 g for most people) supports muscle repair after training.",
  });
  if (durationMin >= 75 || hard) {
    post.push({
      title: `Carbs: about ${round10(w * 1.0)}–${round10(w * 1.2)} g in the first hour or two`,
      detail: "This matters most if you train hard again within 24 hours. Otherwise, a normal balanced meal works.",
      why: "About 1.0–1.2 g/kg of carbs per hour after hard or long sessions restores muscle glycogen fastest.",
    });
  } else {
    post.push({
      title: "Carbs: include them in your next regular meal",
      why: "After shorter easy runs, normal meals refill your energy stores without special timing.",
    });
  }
  post.push({
    title: "Rehydrate: about 1.25–1.5 L for every kg lost",
    detail: "That's about 20–24 fl oz per pound. Weigh yourself before and after to know your losses, or drink to thirst until your urine is pale yellow.",
    why: "You keep losing fluid after exercise, so replacing a bit more than you lost (spread out over a few hours) restores hydration.",
  });
  if (durationMin >= 90 || hot) {
    post.push({
      title: "Include some salt",
      detail: "Salty foods or an electrolyte drink help.",
      why: "Sodium helps your body retain the fluid you drink after sweaty runs.",
    });
  }

  // ---------------- Warnings ----------------
  const warnings: Warning[] = [];
  if (weightAssumed) {
    warnings.push({ level: "info", text: "Add your weight to your profile for personalized gram and ml amounts. These use a 70 kg (154 lb) example." });
  }
  if (durationMin >= 240) {
    warnings.push({ level: "caution", text: "On very long events, don't drink more than you sweat. Weight gain during a run is a warning sign of over-drinking." });
  }
  if (tempF >= 80) {
    warnings.push({ level: "caution", text: "Hot conditions raise fluid and sodium needs. Consider a sweat-rate test to personalize your hydration." });
  }

  return {
    durationMin,
    weightKg: w,
    weightAssumed,
    pre: { items: pre, foods: filterFoods(PRE_FOODS, dietary).slice(0, 5) },
    during: { items: during, foods: needed || durationMin >= 60 ? filterFoods(DURING_FOODS, dietary) : [], needed, carbsPerHour, gels, fluidPerHour },
    post: { items: post, foods: filterFoods(POST_MEALS, dietary).slice(0, 5) },
    warnings,
    sources: NUTRITION_SOURCES,
    disclaimer: NUTRITION_DISCLAIMER,
  };
}

// ---------------- Sweat rate ----------------

export interface SweatRateInput {
  preKg: number;
  postKg: number;
  fluidL: number;
  urineL: number;
  durationMin: number;
}

export interface SweatRateResult {
  lPerHr: number;
  totalLossL: number;
  pctBodyWeightLost: number;
  flags: string[];
}

/**
 * Sweat rate (L/hr) = (pre-run weight − post-run weight + fluid consumed − urine) / hours.
 * 1 kg of body weight lost ≈ 1 L of sweat.
 */
export function calcSweatRate(input: SweatRateInput): SweatRateResult | null {
  const { preKg, postKg, fluidL, urineL, durationMin } = input;
  if (!(preKg > 0) || !(postKg > 0) || !(durationMin > 0) || fluidL < 0 || urineL < 0) return null;
  const totalLossL = preKg - postKg + fluidL - urineL;
  const lPerHr = totalLossL / (durationMin / 60);
  const pct = ((preKg - postKg) / preKg) * 100;
  const flags: string[] = [];
  if (lPerHr <= 0) flags.push("The result is zero or negative. Check that you entered your weights in the right order and the fluid amounts correctly.");
  else if (lPerHr < 0.3) flags.push("That's an unusually low sweat rate. Double-check your entries.");
  else if (lPerHr > 2.5) flags.push("That's an unusually high sweat rate. Double-check your entries. Scale accuracy matters a lot here.");
  if (durationMin < 30) flags.push("Tests are more accurate on runs of 45–60 minutes or more.");
  if (postKg > preKg) flags.push("You gained weight during the run, which suggests you drank more than you sweated. That can be risky on long runs.");
  if (pct >= 2) flags.push(`You lost about ${pct.toFixed(1)}% of your body weight. Losses above ~2% can hurt performance, so try to drink a bit more next time.`);
  return { lPerHr: Math.round(lPerHr * 100) / 100, totalLossL: Math.round(totalLossL * 100) / 100, pctBodyWeightLost: Math.round(pct * 10) / 10, flags };
}
