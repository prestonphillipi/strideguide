import type { RunContext, RunnerProfile } from "../types";
import { cToF } from "../units";
import type { RecItem, Warning } from "./common";

export interface ClothingGroups {
  headwear: RecItem[];
  upper: RecItem[];
  lower: RecItem[];
  handsFeet: RecItem[];
  accessories: RecItem[];
}

export interface ClothingResult {
  baseTempF: number;
  dressForF: number;
  adjustments: string[];
  bandLabel: string;
  groups: ClothingGroups;
  warnings: Warning[];
  tips: string[];
}

export const CLOTHING_GROUP_LABELS: Record<keyof ClothingGroups, string> = {
  headwear: "Headwear",
  upper: "Upper body & layering",
  lower: "Lower body",
  handsFeet: "Gloves & socks",
  accessories: "Accessories & visibility",
};

/**
 * Rule-based clothing recommendation.
 * "Dress-for" temperature = feels-like (or actual) + intensity bonus + runner adjustment.
 * Runners warm up quickly, so a common rule of thumb is to dress for 10–20°F warmer than it is.
 */
export function recommendClothing(ctx: RunContext, profile: Pick<RunnerProfile, "thermal_tendency">): ClothingResult | null {
  const baseC = ctx.feelsLikeC ?? ctx.tempC;
  if (baseC == null) return null;
  const baseTempF = Math.round(cToF(baseC));
  const adjustments: string[] = [];

  let adj = 0;
  if (ctx.runType === "race") {
    adj += 20;
    adjustments.push("+20°F for race effort (you'll heat up fast)");
  } else if (ctx.runType === "tempo" || ctx.runType === "intervals") {
    adj += 15;
    adjustments.push("+15°F for a hard workout");
  } else {
    adj += 10;
    adjustments.push("+10°F for an easy or steady effort");
  }
  if (profile.thermal_tendency === "runs_hot") {
    adj += 5;
    adjustments.push("+5°F because you tend to run hot");
  } else if (profile.thermal_tendency === "runs_cold") {
    adj -= 5;
    adjustments.push("−5°F because you tend to run cold");
  }
  if (ctx.feelsLikeC == null && ctx.wind === "strong" && baseTempF < 55) {
    adj -= 5;
    adjustments.push("−5°F for strong wind (no feels-like entered)");
  }
  if (ctx.conditions === "rain" && baseTempF < 55) {
    adj -= 3;
    adjustments.push("−3°F because cold rain pulls heat away faster");
  }
  const dressForF = baseTempF + adj;
  const long = (ctx.durationMin ?? 0) >= 90;

  const g: ClothingGroups = { headwear: [], upper: [], lower: [], handsFeet: [], accessories: [] };
  let bandLabel: string;

  // ----- Base outfit by dress-for band -----
  if (dressForF >= 75) {
    bandLabel = "Hot";
    g.upper.push({ title: "Singlet or lightweight tank", why: "Maximizes skin exposure so sweat can evaporate and cool you." });
    g.lower.push({ title: "Lightweight running shorts", why: "Minimal fabric keeps you cool; a built-in liner reduces chafing." });
    g.headwear.push({ title: "Visor or light mesh cap", why: "Shades your face without trapping heat on your head." });
  } else if (dressForF >= 65) {
    bandLabel = "Warm";
    g.upper.push({ title: "Short-sleeve technical tee", why: "Moisture-wicking fabric pulls sweat away from your skin. Avoid cotton, which stays wet." });
    g.lower.push({ title: "Running shorts", why: "You'll warm up quickly; shorts keep your legs from overheating." });
  } else if (dressForF >= 55) {
    bandLabel = "Mild";
    g.upper.push({ title: "Short-sleeve tee (or light long-sleeve if you start chilly)", why: "Ideal running weather: you may feel cool for the first mile, but you'll warm up fast." });
    g.lower.push({ title: "Running shorts", why: "Legs generate lots of heat and rarely need covering at this temperature." });
  } else if (dressForF >= 45) {
    bandLabel = "Cool";
    g.upper.push({ title: "Long-sleeve technical shirt", why: "Light coverage holds a little warmth while still wicking sweat." });
    g.lower.push({ title: "Shorts or capris", why: "Most runners are comfortable in shorts here; capris if you run cold." });
    g.handsFeet.push({ title: "Light gloves (optional)", why: "Hands chill first; thin gloves are easy to tuck in a waistband once you warm up." });
  } else if (dressForF >= 35) {
    bandLabel = "Chilly";
    g.upper.push({ title: "Long-sleeve base layer", why: "A snug wicking layer next to skin keeps you dry, which keeps you warm." });
    g.upper.push({ title: "Light jacket or vest", why: "Blocks wind and adds warmth to your core; unzip to vent as you heat up." });
    g.lower.push({ title: "Running tights or joggers", why: "Covering your legs prevents stiff, cold muscles." });
    g.handsFeet.push({ title: "Light gloves", why: "Your hands lose heat quickly because blood flow shifts to working muscles." });
    g.headwear.push({ title: "Headband or ear warmer", why: "Protects ears from cold while letting heat escape from the top of your head." });
  } else if (dressForF >= 25) {
    bandLabel = "Cold";
    g.upper.push({ title: "Thermal long-sleeve base layer", why: "Brushed or thermal fabric traps warm air while wicking sweat." });
    g.upper.push({ title: "Wind-resistant running jacket", why: "Wind is what makes cold runs miserable; a shell blocks it." });
    g.lower.push({ title: "Thermal or fleece-lined tights", why: "Extra insulation for large leg muscles keeps them supple." });
    g.handsFeet.push({ title: "Insulated gloves", why: "Thicker gloves prevent numb fingers in sub-freezing air." });
    g.handsFeet.push({ title: "Wool-blend running socks", why: "Wool stays warm even when damp." });
    g.headwear.push({ title: "Beanie / running hat", why: "Covers ears and holds in heat when it's below freezing." });
  } else if (dressForF >= 15) {
    bandLabel = "Very cold";
    g.upper.push({ title: "Thermal base layer + light mid-layer", why: "Two thin layers trap more warmth than one thick one and are easier to adjust." });
    g.upper.push({ title: "Windproof outer jacket", why: "Blocks wind chill, the biggest threat to comfort in deep cold." });
    g.lower.push({ title: "Thermal tights (wind-front tights if available)", why: "Wind-blocking panels protect your thighs and hips." });
    g.lower.push({ title: "Wind-blocking underwear", why: "Extra protection for sensitive areas in very cold wind." });
    g.handsFeet.push({ title: "Mittens or glove liners + mittens", why: "Mittens keep fingers together and are warmer than gloves." });
    g.handsFeet.push({ title: "Thick wool-blend socks", why: "Feet stay warm even if snow or slush gets in." });
    g.headwear.push({ title: "Thermal beanie", why: "Prevents major heat loss and protects ears from frostbite." });
    g.accessories.push({ title: "Neck gaiter / buff", why: "Pull it over your mouth to warm the air you breathe." });
  } else {
    bandLabel = "Extreme cold";
    g.upper.push({ title: "Thermal base + insulating mid-layer + windproof shell", why: "Three layers are needed to hold heat in extreme cold." });
    g.lower.push({ title: "Thermal tights + wind pants", why: "Double layer for the legs blocks bitter wind." });
    g.handsFeet.push({ title: "Insulated mittens (with liners)", why: "Fingers are highly vulnerable to frostbite in these conditions." });
    g.handsFeet.push({ title: "Thick wool socks", why: "Keeps toes warm and dry." });
    g.headwear.push({ title: "Balaclava or face mask + beanie", why: "Covers exposed skin on the face, which can freeze in minutes." });
    g.accessories.push({ title: "Consider a treadmill run instead", why: "Conditions this cold carry real frostbite and hypothermia risk." });
  }

  // ----- Weather modifiers -----
  const cond = ctx.conditions;
  if (cond === "rain") {
    g.upper.push({ title: "Lightweight water-resistant shell", why: "Keeps rain off your core; choose a breathable one so you don't overheat inside it." });
    if (!g.headwear.some((h) => h.title.includes("cap"))) {
      g.headwear.push({ title: "Brimmed running cap", why: "The brim keeps rain out of your eyes." });
    }
    g.accessories.push({ title: "Anti-chafe balm", why: "Wet fabric rubs more. Apply to feet, thighs, underarms and chest." });
    g.handsFeet.push({ title: "Moisture-wicking socks (no cotton)", why: "Synthetic or wool socks reduce blisters when wet." });
  }
  if (cond === "snow") {
    g.accessories.push({ title: "Traction devices (e.g., slip-on spikes)", why: "Adds grip on packed snow and ice to prevent falls." });
    if (!g.handsFeet.some((h) => h.title.toLowerCase().includes("wool"))) {
      g.handsFeet.push({ title: "Wool-blend socks", why: "Wool keeps feet warm even when snow soaks through." });
    }
  }
  if (ctx.wind === "strong" || (ctx.wind === "breezy" && dressForF < 50)) {
    if (!g.upper.some((u) => u.title.toLowerCase().includes("wind") || u.title.toLowerCase().includes("shell"))) {
      g.upper.push({ title: "Wind-resistant vest or shell", why: "Wind strips heat from your body; a thin shell makes a big difference." });
    }
    g.accessories.push({ title: "Plan an out-and-back into the wind first", why: "Run into the wind while fresh and dry, so it's at your back when you're sweaty." });
  }
  if (ctx.humidity === "high" && dressForF >= 60) {
    g.upper.push({ title: "Choose the lightest, most breathable fabric you own", why: "High humidity slows sweat evaporation, so you'll feel hotter than the temperature suggests." });
  }
  if (cond === "sunny") {
    g.accessories.push({ title: "Sunglasses", why: "Reduce glare and eye strain." });
    if (dressForF >= 55) g.accessories.push({ title: "Sweat-resistant sunscreen (SPF 30+)", why: "UV exposure adds up quickly on longer runs." });
    if (g.headwear.length === 0 && dressForF >= 55) g.headwear.push({ title: "Cap or visor", why: "Shades your eyes and face from direct sun." });
  }
  if (ctx.timeOfDay === "dawn" || ctx.timeOfDay === "dusk" || ctx.timeOfDay === "night" || cond === "fog") {
    g.accessories.push({ title: "Reflective vest or reflective details", why: "Drivers see reflective gear from much farther away in low light." });
    g.accessories.push({ title: ctx.timeOfDay === "night" ? "Headlamp + rear blinking light" : "Clip-on or blinking safety light", why: "A light helps you see the path and makes you visible to traffic." });
  }
  if (ctx.terrain === "trail" && dressForF < 50) {
    g.accessories.push({ title: "Carry an extra layer in a pack", why: "Trail runs are slower and more remote, so you can get cold if you stop or get hurt." });
  }
  if (long && dressForF < 50) {
    g.accessories.push({ title: "Removable layer you can tie around your waist", why: "On long runs you'll warm up and may want to shed a layer, then need it again if you slow down." });
  }
  if (long && dressForF >= 60) {
    g.accessories.push({ title: "Anti-chafe balm", why: "Long, sweaty runs make chafing more likely." });
  }
  if (g.handsFeet.length === 0) {
    g.handsFeet.push({ title: "Moisture-wicking running socks", why: "Synthetic or merino socks prevent blisters. Skip cotton." });
  }
  if (g.headwear.length === 0) {
    g.headwear.push({ title: "None needed (optional cap)", why: "Your head is a major heat outlet. Leave it uncovered unless sun or rain calls for a cap." });
  }

  // De-duplicate accessories by title.
  g.accessories = g.accessories.filter((a, i, arr) => arr.findIndex((b) => b.title === a.title) === i);

  // ----- Safety warnings (based on the actual feels-like, not dress-for) -----
  const warnings: Warning[] = [];
  if (cond === "thunderstorm") {
    warnings.push({ level: "danger", text: "Thunderstorm: do not run outside. Lightning is a serious risk. Move your run indoors or reschedule until 30 minutes after the last thunder." });
  }
  if (baseTempF >= 90) {
    warnings.push({ level: "danger", text: "Extreme heat: high risk of heat illness. Shorten the run, slow down, run in the early morning or on a treadmill, and stop immediately if you feel dizzy, confused or stop sweating." });
  } else if (baseTempF >= 80) {
    warnings.push({ level: "caution", text: "Hot conditions: slow your pace, carry fluids, and watch for heat-illness signs (headache, nausea, chills)." });
  }
  if (baseTempF >= 70 && ctx.humidity === "high") {
    warnings.push({ level: "caution", text: "High heat + humidity: sweat can't evaporate well. Expect to run slower than usual." });
  }
  if (baseTempF <= 0) {
    warnings.push({ level: "danger", text: "Dangerous cold: exposed skin can get frostbite within 30 minutes or less. Cover all skin, stay close to home, or move indoors." });
  } else if (baseTempF <= 15) {
    warnings.push({ level: "caution", text: "Very cold: cover ears, fingers and face, and watch for numb or white patches of skin (early frostbite)." });
  }
  if (cond === "snow") {
    warnings.push({ level: "caution", text: "Snow or ice: footing is unreliable. Shorten your stride, slow down, and avoid hard workouts on slick surfaces." });
  }
  if (ctx.wind === "strong") {
    warnings.push({ level: "caution", text: "Strong wind: watch for falling branches and debris, and expect effort to feel harder than pace suggests." });
  }
  if (cond === "fog" || ctx.timeOfDay === "night") {
    warnings.push({ level: "caution", text: "Low visibility: wear reflective gear and a light, run facing traffic, and choose familiar, well-lit routes." });
  }

  const tips = [
    "If you feel slightly chilly in the first mile, you're probably dressed right.",
    "Wicking fabrics (polyester, nylon, merino) beat cotton in every condition.",
  ];

  return { baseTempF, dressForF, adjustments, bandLabel, groups: g, warnings, tips };
}
