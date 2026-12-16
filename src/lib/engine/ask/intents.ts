export type IntentId =
  | "shoe_for_run"
  | "shoe_replace"
  | "shoe_rotation"
  | "what_to_wear"
  | "fuel_during"
  | "pre_run_meal"
  | "post_run_food"
  | "hydration"
  | "sweat_rate"
  | "caffeine"
  | "recover_after"
  | "warmup"
  | "sore_area"
  | "rest_day"
  | "pain"
  | "help";

interface IntentDef {
  id: IntentId;
  patterns: [RegExp, number][];
}

// Each pattern adds weight; the highest-scoring intent above the threshold wins.
const INTENTS: IntentDef[] = [
  {
    id: "pain",
    patterns: [
      [/\bpain(ful)?\b|\bhurts?\b|\binjur(y|ed|ies)\b|\bsharp\b|\bswollen\b|\bswelling\b|\bstress fracture\b|\blimp/, 5],
    ],
  },
  {
    id: "shoe_replace",
    patterns: [
      [/\b(replac(e|ing)|retir(e|ing)|new pair|worn out|wear out|lifespan|how many (miles|km|kilometers))\b/, 3],
      [/\bshoes?\b|\bsneakers?\b|\bpair\b|\btrainers?\b/, 2],
      [/\bmileage\b/, 2],
    ],
  },
  {
    id: "shoe_rotation",
    patterns: [
      [/\brotat(e|ion|ing)\b/, 4],
      [/\bshoes?\b|\bsneakers?\b/, 1],
      [/\bhow many (pairs|shoes)\b/, 3],
    ],
  },
  {
    id: "shoe_for_run",
    patterns: [
      [/\bshoes?\b|\bsneakers?\b|\bfootwear\b|\bcarbon[\s-]?plate|\bsupershoes?\b|\btrainers?\b/, 4],
      [/\bwhich (pair|one)\b/, 2],
      [/\bwear\b|\buse\b|\bpick\b|\bchoose\b/, 1],
    ],
  },
  {
    id: "what_to_wear",
    patterns: [
      [/\bdress\b|\bclothes\b|\bclothing\b|\boutfit\b|\blayers?\b|\blayering\b|\bkit\b/, 4],
      [/\bwhat (should|do) i wear\b|\bwhat to wear\b|\bhow (should|do) i dress\b/, 4],
      [/\bjacket\b|\btights\b|\bgloves\b|\bshorts\b|\bhat\b|\bbeanie\b|\bsleeves?\b|\bvest\b|\bheadlamp\b|\breflective\b/, 3],
      [/\bwear\b/, 1],
      [/\bcold\b|\bhot\b|\brain\b|\bsnow\b|\bwind(y)?\b|\bdegrees?\b|°/, 1],
    ],
  },
  {
    id: "fuel_during",
    patterns: [
      [/\bgels?\b|\bchews\b|\bcarbs? per hour\b|\bfuel(ing)? during\b|\bduring (my|the|a) (run|race|long run)\b/, 5],
      [/\bhow (much|many)\b.*\b(fuel|carbs?|gels?)\b/, 3],
      [/\bfuel(ing)?\b|\bcarbs?\b|\benergy\b|\bbring\b|\bbonk/, 2],
    ],
  },
  {
    id: "pre_run_meal",
    patterns: [
      [/\b(eat|food|meal|breakfast|snack|carb[\s-]?load(ing)?)\b.*\bbefore\b|\bbefore\b.*\b(eat|food|meal|breakfast|snack)\b/, 5],
      [/\bpre[\s-]?(run|race)\b/, 4],
      [/\bbreakfast\b|\bcarb[\s-]?load/, 3],
      [/\beat\b|\bmeal\b|\bfood\b/, 1],
    ],
  },
  {
    id: "post_run_food",
    patterns: [
      [/\b(eat|food|meal|refuel|protein|snack)\b.*\bafter\b|\bafter\b.*\b(eat|food|meal|refuel|protein)\b/, 5],
      [/\bpost[\s-]?(run|race|workout)\b.*\b(eat|food|meal|nutrition|protein|snack)\b|\brecovery (meal|food|drink|shake)\b/, 5],
      [/\bprotein\b|\brefuel\b/, 3],
    ],
  },
  {
    id: "hydration",
    patterns: [
      [/\bhydrat(e|ion|ed)\b|\bdehydrat|\bfluids?\b|\belectrolytes?\b|\bsodium\b|\bsalt\b/, 4],
      [/\bwater\b|\bdrink\b/, 3],
      [/\bhow much\b/, 1],
    ],
  },
  {
    id: "sweat_rate",
    patterns: [
      [/\bsweat[\s-]?rate\b|\bsweat test\b|\bhow much (do i )?sweat\b/, 6],
      [/\bsweat(ing|y)?\b/, 2],
    ],
  },
  {
    id: "caffeine",
    patterns: [[/\bcaffeine\b|\bcoffee\b|\bespresso\b|\bpre[\s-]?workout\b/, 6]],
  },
  {
    id: "warmup",
    patterns: [
      [/\bwarm[\s-]?ups?\b|\bwarming up\b|\bdynamic stretch/, 5],
      [/\bbefore (my|a|the) (run|race|workout)\b.*\bstretch|\bstretch\b.*\bbefore\b/, 4],
      [/\bactivation\b|\bdrills?\b|\bstrides\b/, 3],
    ],
  },
  {
    id: "recover_after",
    patterns: [
      [/\brecover(y|ing)?\b|\bcool[\s-]?down\b/, 4],
      [/\bafter (my|a|the|long|hard|tempo|race)\b.*\b(run|race|workout)?/, 2],
      [/\bstretch(es|ing)?\b/, 2],
    ],
  },
  {
    id: "sore_area",
    patterns: [
      [/\bsore(ness)?\b|\btight(ness)?\b|\bstiff(ness)?\b|\baching\b|\bachy\b|\bdoms\b/, 5],
    ],
  },
  {
    id: "rest_day",
    patterns: [
      [/\brest[\s-]?days?\b|\boff[\s-]?days?\b/, 5],
      [/\bfoam[\s-]?roll(er|ing)?\b|\bmobility\b|\bstrength (training|work|exercises)\b|\bcross[\s-]?train/, 4],
    ],
  },
  {
    id: "help",
    patterns: [
      [/^\s*(hi|hello|hey|yo|help)\b|\bwhat can you (do|help)|\bhow does this work\b|\bwho are you\b/, 5],
    ],
  },
];

const THRESHOLD = 3;

export function matchIntent(text: string): { id: IntentId; score: number } | null {
  const t = text.toLowerCase();
  let best: { id: IntentId; score: number } | null = null;
  for (const intent of INTENTS) {
    let score = 0;
    for (const [re, w] of intent.patterns) if (re.test(t)) score += w;
    if (score > (best?.score ?? 0)) best = { id: intent.id, score };
  }
  if (!best || best.score < THRESHOLD) return null;

  // Tie-breakers for common overlaps.
  if (best.id === "shoe_for_run" && /\b(replac(e|ing)|retir(e|ing)|lifespan|worn|how many (miles|km))\b/.test(t)) return { id: "shoe_replace", score: best.score };
  if (best.id === "recover_after" && /\b(eat|food|meal|protein)\b/.test(t)) return { id: "post_run_food", score: best.score };
  if (best.id === "hydration" && /\bsweat[\s-]?rate\b/.test(t)) return { id: "sweat_rate", score: best.score };
  return best;
}
