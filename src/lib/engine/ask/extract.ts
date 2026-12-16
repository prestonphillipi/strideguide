import type { Conditions, Humidity, RunType, Terrain, TimeOfDay, UnitTemp, Wind } from "../../types";
import { fToC, miToKm } from "../../units";
import type { BodyArea } from "../exercises";

export interface Extracted {
  distanceKm?: number;
  tempC?: number;
  durationMin?: number;
  runType?: RunType;
  terrain?: Terrain;
  conditions?: Conditions;
  wind?: Wind;
  humidity?: Humidity;
  timeOfDay?: TimeOfDay;
  when?: "today" | "tomorrow";
  sore?: BodyArea[];
  coldHint?: boolean;
  hotHint?: boolean;
}

const RACE_DISTANCES: [RegExp, number][] = [
  [/\bhalf[\s-]?marathon\b|\bhalf\b(?=.*\brace\b)/, 21.0975],
  [/\bultra(?:[\s-]?marathon)?\b|\b50\s?k\b/, 50],
  [/\bmarathon\b/, 42.195],
  [/\b10\s?k\b/, 10],
  [/\b5\s?k\b/, 5],
];

/** Pull run details out of a free-text question using simple patterns. */
export function extract(text: string, unitTemp: UnitTemp = "F"): Extracted {
  const t = ` ${text.toLowerCase().replace(/[’']/g, "'")} `;
  const out: Extracted = {};

  // ----- Distance -----
  const mi = t.match(/(\d+(?:\.\d+)?)\s*(?:-\s*)?(?:miles?|mi)\b/);
  const km = t.match(/(\d+(?:\.\d+)?)\s*(?:-\s*)?(?:kilometers?|kilometres?|kms?)\b/);
  if (mi) out.distanceKm = miToKm(parseFloat(mi[1]));
  else if (km) out.distanceKm = parseFloat(km[1]);
  else {
    for (const [re, d] of RACE_DISTANCES) {
      if (re.test(t)) {
        out.distanceKm = d;
        break;
      }
    }
  }

  // ----- Temperature -----
  const temp =
    t.match(/(-?\d{1,3})\s*(?:°|º|deg(?:rees?)?)\s*(f|c|fahrenheit|celsius)?\b/) ??
    t.match(/(-?\d{1,3})\s*(f|c)\b(?!\w)/);
  if (temp) {
    const v = parseInt(temp[1], 10);
    const u = temp[2]?.[0];
    const unit: UnitTemp = u === "c" ? "C" : u === "f" ? "F" : unitTemp;
    out.tempC = unit === "F" ? fToC(v) : v;
  }
  if (/\b(cold|chilly|freezing|frigid|winter|icy)\b/.test(t)) out.coldHint = true;
  if (/\b(hot|heat|warm|summer|scorching)\b/.test(t)) out.hotHint = true;

  // ----- Duration -----
  const hrs = t.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/);
  const mins = t.match(/(\d+)\s*(?:minutes?|mins?|m)\b(?!i)/);
  if (hrs) out.durationMin = Math.round(parseFloat(hrs[1]) * 60 + (mins ? parseInt(mins[1], 10) : 0));
  else if (mins) out.durationMin = parseInt(mins[1], 10);

  // ----- Run type -----
  if (/\brace\b|\brace[\s-]?day\b|\bracing\b|\bmarathon\b|\bhalf[\s-]?marathon\b/.test(t) && !/\brace (shoes?|flats?)\b/.test(t)) out.runType = "race";
  if (/\blong run\b|\blong runs\b|\blong one\b/.test(t)) out.runType = "long";
  else if (/\btempo\b|\bthreshold\b/.test(t)) out.runType = "tempo";
  else if (/\bintervals?\b|\bspeed ?work\b|\btrack workout\b|\brepeats\b|\bfartlek\b/.test(t)) out.runType = "intervals";
  else if (/\brecovery run\b/.test(t)) out.runType = "recovery";
  else if (/\beasy run\b|\beasy\b/.test(t) && !out.runType) out.runType = "easy";

  // ----- Terrain -----
  if (/\btrails?\b/.test(t)) out.terrain = "trail";
  else if (/\btreadmill\b/.test(t)) out.terrain = "treadmill";
  else if (/\btrack\b/.test(t)) out.terrain = "track";

  // ----- Weather -----
  if (/\bthunder|\blightning\b|\bstorms?\b/.test(t)) out.conditions = "thunderstorm";
  else if (/\brain(?:y|ing)?\b|\bwet\b|\bdrizzl/.test(t)) out.conditions = "rain";
  else if (/\bsnow(?:y|ing)?\b|\bicy\b|\bice\b|\bsleet\b/.test(t)) out.conditions = "snow";
  else if (/\bfog(?:gy)?\b/.test(t)) out.conditions = "fog";
  else if (/\bsunny\b|\bsun\b/.test(t)) out.conditions = "sunny";
  else if (/\bcloudy\b|\bovercast\b/.test(t)) out.conditions = "cloudy";

  if (/\bvery windy\b|\bstrong wind|\bgusty\b|\bgusts\b/.test(t)) out.wind = "strong";
  else if (/\bwindy\b|\bwind\b|\bbreezy\b/.test(t)) out.wind = "breezy";
  if (/\bhumid\b|\bmuggy\b|\bsticky\b/.test(t)) out.humidity = "high";

  if (/\bmorning\b|\bdawn\b|\bsunrise\b|\bearly\b/.test(t)) out.timeOfDay = "dawn";
  else if (/\bevening\b|\bdusk\b|\bsunset\b/.test(t)) out.timeOfDay = "dusk";
  else if (/\bnight\b|\bdark\b/.test(t)) out.timeOfDay = "night";

  if (/\btomorrow\b/.test(t)) out.when = "tomorrow";
  else if (/\btoday\b|\btonight\b|\bthis (morning|afternoon|evening)\b/.test(t)) out.when = "today";

  // ----- Sore areas -----
  const sore: BodyArea[] = [];
  if (/\bcal(f|ves)\b|\bachilles\b|\bshins?\b/.test(t)) sore.push("calves");
  if (/\bhamstrings?\b|\bhammies\b/.test(t)) sore.push("hamstrings");
  if (/\bquads?\b|\bquadriceps\b|\bthighs?\b/.test(t)) sore.push("quads");
  if (/\bhips?\b|\bhip flexors?\b|\bit band\b|\bitb\b/.test(t)) sore.push("hips");
  if (/\bglutes?\b|\bbutt\b/.test(t)) sore.push("glutes");
  if (/\blower back\b|\bback\b/.test(t)) sore.push("lower_back");
  if (/\bfeet\b|\bfoot\b|\barch(es)?\b|\bheels?\b|\bplantar\b|\bankles?\b/.test(t)) sore.push("feet");
  if (sore.length) out.sore = sore;

  return out;
}
