// Labels for dropdowns and chips, shared between forms and displays.

export type Option<T extends string = string> = { value: T; label: string };

export const RUN_TYPES = [
  { value: "easy", label: "Easy" },
  { value: "long", label: "Long run" },
  { value: "tempo", label: "Tempo" },
  { value: "intervals", label: "Intervals" },
  { value: "recovery", label: "Recovery" },
  { value: "race", label: "Race" },
] as const;

export const TERRAINS = [
  { value: "road", label: "Road" },
  { value: "track", label: "Track" },
  { value: "trail", label: "Trail" },
  { value: "treadmill", label: "Treadmill" },
  { value: "mixed", label: "Mixed" },
] as const;

export const CONDITIONS = [
  { value: "sunny", label: "Sunny" },
  { value: "cloudy", label: "Cloudy" },
  { value: "rain", label: "Rain" },
  { value: "snow", label: "Snow / ice" },
  { value: "thunderstorm", label: "Thunderstorm" },
  { value: "fog", label: "Fog" },
] as const;

export const WINDS = [
  { value: "calm", label: "Calm" },
  { value: "breezy", label: "Breezy" },
  { value: "strong", label: "Strong" },
] as const;

export const HUMIDITIES = [
  { value: "low", label: "Low" },
  { value: "moderate", label: "Moderate" },
  { value: "high", label: "High" },
] as const;

export const TIMES_OF_DAY = [
  { value: "dawn", label: "Dawn" },
  { value: "day", label: "Daytime" },
  { value: "dusk", label: "Dusk" },
  { value: "night", label: "Night" },
] as const;

export const SHOE_TYPES = [
  { value: "daily_trainer", label: "Daily trainer" },
  { value: "max_cushion", label: "Max cushion" },
  { value: "tempo_speed", label: "Tempo / speed" },
  { value: "racing_plate", label: "Racing / carbon plate" },
  { value: "trail", label: "Trail" },
  { value: "stability", label: "Stability" },
] as const;

export const EXPERIENCE = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
] as const;

export const GOALS = [
  { value: "general_fitness", label: "General fitness" },
  { value: "5k", label: "5K" },
  { value: "10k", label: "10K" },
  { value: "half", label: "Half marathon" },
  { value: "marathon", label: "Marathon" },
  { value: "ultra", label: "Ultra marathon" },
] as const;

export const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "nonbinary", label: "Non-binary" },
  { value: "prefer_not", label: "Prefer not to say" },
] as const;

export const FOOT_STRIKES = [
  { value: "heel", label: "Heel" },
  { value: "midfoot", label: "Midfoot" },
  { value: "forefoot", label: "Forefoot" },
  { value: "unsure", label: "Unsure" },
] as const;

export const ARCH_TYPES = [
  { value: "low", label: "Low / flat" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "unsure", label: "Unsure" },
] as const;

export const PRONATIONS = [
  { value: "neutral", label: "Neutral" },
  { value: "overpronation", label: "Overpronation" },
  { value: "supination", label: "Supination" },
  { value: "unsure", label: "Unsure" },
] as const;

export const THERMAL = [
  { value: "runs_hot", label: "I run hot" },
  { value: "neutral", label: "Neutral" },
  { value: "runs_cold", label: "I run cold" },
] as const;

export const SWEAT_LEVELS = [
  { value: "light", label: "Light" },
  { value: "moderate", label: "Moderate" },
  { value: "heavy", label: "Heavy" },
] as const;

export const SENSITIVITY = [
  { value: "low", label: "Low" },
  { value: "moderate", label: "Moderate" },
  { value: "high", label: "High" },
] as const;

export const CAFFEINE = [
  { value: "none", label: "None" },
  { value: "low", label: "Low" },
  { value: "moderate", label: "Moderate" },
  { value: "high", label: "High" },
] as const;

export const DIETARY = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "gluten_free", label: "Gluten-free" },
  { value: "dairy_free", label: "Dairy-free" },
] as const;

export const FEELS = [
  { value: "great", label: "Great" },
  { value: "good", label: "Good" },
  { value: "ok", label: "OK" },
  { value: "tough", label: "Tough" },
  { value: "bad", label: "Bad" },
] as const;

export function labelOf(list: readonly { value: string; label: string }[], v: string | null | undefined): string {
  if (!v) return "—";
  return list.find((o) => o.value === v)?.label ?? v;
}

export function values<T extends readonly { value: string }[]>(list: T): [T[number]["value"], ...T[number]["value"][]] {
  return list.map((o) => o.value) as [T[number]["value"], ...T[number]["value"][]];
}
