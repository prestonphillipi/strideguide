import type { RunnerProfile, RunType, ShoeType, ShoeWithMileage, Terrain } from "../types";
import { labelOf, RUN_TYPES, SHOE_TYPES } from "../options";

export const MILEAGE_GUIDELINE_NOTE =
  "Mileage is a guideline, not a guaranteed replacement date. Also watch for flattened or creased midsoles, worn outsole tread, and new aches after runs.";

const CATEGORY_WHY: Record<ShoeType, string> = {
  daily_trainer:
    "A daily trainer balances cushioning, durability and stability, so it handles most easy and steady miles comfortably.",
  max_cushion:
    "Max-cushion shoes spread impact over more foam, which reduces fatigue in your legs on longer or recovery-focused runs.",
  tempo_speed:
    "Lightweight tempo shoes are more responsive, making it easier to hold faster paces without the bulk of a daily trainer.",
  racing_plate:
    "Racing shoes (often carbon-plated) are the lightest and most propulsive. They're best saved for races and key workouts to keep their foam fresh.",
  trail:
    "Trail shoes have lugged outsoles for grip on dirt, mud and rocks, plus tougher uppers and often rock protection underfoot.",
  stability:
    "Stability shoes add support features that limit excessive inward foot roll, which many runners who overpronate find more comfortable.",
};

/** Preferred shoe categories for each run type, best first. */
export const PREFERRED: Record<RunType, ShoeType[]> = {
  easy: ["daily_trainer", "max_cushion", "stability"],
  recovery: ["max_cushion", "daily_trainer", "stability"],
  long: ["max_cushion", "daily_trainer", "stability"],
  tempo: ["tempo_speed", "racing_plate", "daily_trainer"],
  intervals: ["tempo_speed", "racing_plate", "daily_trainer"],
  race: ["racing_plate", "tempo_speed"],
};

const RUN_PURPOSE: Record<RunType, string> = {
  easy: "Easy runs call for comfort and durability",
  recovery: "Recovery runs are about protecting tired legs, so softer cushioning helps",
  long: "Long runs reward comfortable, protective cushioning as fatigue builds",
  tempo: "Tempo runs benefit from a lighter, more responsive shoe",
  intervals: "Interval workouts benefit from a light, responsive shoe for fast repeats",
  race: "On race day, your lightest, fastest shoe helps you perform",
};

export type WearStatus = "good" | "plan" | "replace";

export function wearStatus(totalKm: number, lifespanKm: number): { status: WearStatus; pct: number; label: string } {
  const pct = lifespanKm > 0 ? (totalKm / lifespanKm) * 100 : 0;
  if (pct >= 100) return { status: "replace", pct, label: "Past expected lifespan" };
  if (pct >= 75) return { status: "plan", pct, label: "Plan a replacement" };
  return { status: "good", pct, label: "Good" };
}

export interface ShoeRecommendation {
  pick: ShoeWithMileage | null;
  alternatives: ShoeWithMileage[];
  idealCategories: ShoeType[];
  headline: string;
  reasons: string[];
  missingCategory: { type: ShoeType; label: string; why: string } | null;
  notes: string[];
}

export function recommendShoe(
  runType: RunType,
  terrain: Terrain,
  shoes: ShoeWithMileage[],
  profile: Pick<RunnerProfile, "pronation" | "arch_type">,
): ShoeRecommendation {
  const active = shoes.filter((s) => s.status === "active");
  const isTrail = terrain === "trail";
  const wantsStability = profile.pronation === "overpronation" || profile.arch_type === "low";

  let ideal: ShoeType[] = isTrail ? ["trail"] : [...PREFERRED[runType]];
  if (!isTrail && wantsStability && !(runType === "race" || runType === "tempo" || runType === "intervals")) {
    ideal = ["stability", ...ideal.filter((t) => t !== "stability")];
  }

  const reasons: string[] = [];
  const notes: string[] = [];
  const runLabel = labelOf(RUN_TYPES, runType).toLowerCase();

  // Score each active shoe: category rank first, then fewer miles relative to lifespan.
  const scored = active
    .map((s) => {
      const rank = ideal.indexOf(s.shoe_type);
      const wear = wearStatus(s.total_km, s.lifespan_km);
      let score = rank === -1 ? -1000 : 100 - rank * 20;
      if (wear.status === "replace") score -= 35;
      else if (wear.status === "plan") score -= 8;
      // Trail shoes on road and vice versa are poor fits.
      if (!isTrail && s.shoe_type === "trail") score -= 50;
      return { s, score, rank, wear };
    })
    .sort((a, b) => b.score - a.score || a.wear.pct - b.wear.pct);

  const best = scored.find((x) => x.rank !== -1) ?? null;
  const pick = best?.s ?? null;
  const alternatives = scored.filter((x) => x.rank !== -1 && x.s.id !== pick?.id).map((x) => x.s).slice(0, 2);

  let missingCategory: ShoeRecommendation["missingCategory"] = null;
  let headline: string;

  if (pick) {
    const cat = labelOf(SHOE_TYPES, pick.shoe_type).toLowerCase();
    headline = `Wear your ${pick.nickname} for this ${runLabel}.`;
    reasons.push(`${isTrail ? "Trail terrain needs grip and protection" : RUN_PURPOSE[runType]}, and your ${pick.nickname} is a ${cat} shoe.`);
    reasons.push(CATEGORY_WHY[pick.shoe_type]);
    if (best && best.wear.status === "replace") {
      notes.push(`Your ${pick.nickname} is past its expected lifespan. Check it for wear and consider replacing it soon.`);
    } else if (best && best.wear.status === "plan") {
      notes.push(`Your ${pick.nickname} is at ${Math.round(best.wear.pct)}% of its expected lifespan. Start planning a replacement.`);
    }
    if (best && best.rank > 0) {
      const top = ideal[0];
      missingCategory = { type: top, label: labelOf(SHOE_TYPES, top), why: CATEGORY_WHY[top] };
      notes.push(`It's a reasonable choice, though a ${labelOf(SHOE_TYPES, top).toLowerCase()} shoe would be ideal for this run.`);
    }
  } else {
    const top = ideal[0];
    missingCategory = { type: top, label: labelOf(SHOE_TYPES, top), why: CATEGORY_WHY[top] };
    headline = active.length
      ? `None of your active shoes is a great fit, so consider a ${labelOf(SHOE_TYPES, top).toLowerCase()} shoe.`
      : `Add your shoes to get a pick from your rotation. A ${labelOf(SHOE_TYPES, top).toLowerCase()} shoe fits this run best.`;
    reasons.push(`${isTrail ? "Trail terrain needs grip and protection" : RUN_PURPOSE[runType]}.`);
    reasons.push(CATEGORY_WHY[top]);
    if (active.length && !isTrail) {
      const fallback = active
        .filter((s) => s.shoe_type !== "trail")
        .sort((a, b) => a.total_km / a.lifespan_km - b.total_km / b.lifespan_km)[0];
      if (fallback) notes.push(`For now, your ${fallback.nickname} will work. Just ease into the effort.`);
    }
  }

  if (wantsStability && !isTrail && (pick?.shoe_type === "stability" || ideal[0] === "stability")) {
    reasons.push("Your profile notes overpronation or low arches, so stability support is prioritized on easier days.");
  }
  if (runType === "race" && pick && pick.shoe_type === "racing_plate") {
    notes.push("Do at least one workout in your race shoes beforehand. Nothing new on race day.");
  }

  return { pick, alternatives, idealCategories: ideal, headline, reasons, missingCategory, notes };
}

export const shoeCategoryWhy = (t: ShoeType) => CATEGORY_WHY[t];
