// Shared domain types. Database values are stored in metric.

export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type Goal = "general_fitness" | "5k" | "10k" | "half" | "marathon" | "ultra";
export type Terrain = "road" | "track" | "trail" | "treadmill" | "mixed";
export type FootStrike = "heel" | "midfoot" | "forefoot" | "unsure";
export type ArchType = "low" | "normal" | "high" | "unsure";
export type Pronation = "neutral" | "overpronation" | "supination" | "unsure";
export type ThermalTendency = "runs_hot" | "neutral" | "runs_cold";
export type SweatLevel = "light" | "moderate" | "heavy";
export type Sensitivity = "low" | "moderate" | "high";
export type CaffeineTolerance = "none" | "low" | "moderate" | "high";
export type Dietary = "vegetarian" | "vegan" | "gluten_free" | "dairy_free";
export type Gender = "female" | "male" | "nonbinary" | "prefer_not";

export type RunType = "easy" | "long" | "tempo" | "intervals" | "recovery" | "race";
export type Conditions = "sunny" | "cloudy" | "rain" | "snow" | "thunderstorm" | "fog";
export type Wind = "calm" | "breezy" | "strong";
export type Humidity = "low" | "moderate" | "high";
export type TimeOfDay = "dawn" | "day" | "dusk" | "night";

export type ShoeType =
  | "daily_trainer"
  | "max_cushion"
  | "tempo_speed"
  | "racing_plate"
  | "trail"
  | "stability";

export type UnitDistance = "mi" | "km";
export type UnitTemp = "F" | "C";
export type UnitWeight = "lb" | "kg";

export interface Profile {
  id: string;
  display_name: string | null;
  age: number | null;
  gender: Gender | null;
  height_cm: number | null;
  weight_kg: number | null;
  experience_level: ExperienceLevel | null;
  weekly_distance_km: number | null;
  typical_pace_sec_per_km: number | null;
  goal: Goal | null;
  target_race_date: string | null;
  terrain: Terrain | null;
  foot_strike: FootStrike | null;
  arch_type: ArchType | null;
  pronation: Pronation | null;
  thermal_tendency: ThermalTendency | null;
  sweat_level: SweatLevel | null;
  stomach_sensitivity: Sensitivity | null;
  caffeine_tolerance: CaffeineTolerance | null;
  dietary: Dietary[];
  unit_distance: UnitDistance;
  unit_temp: UnitTemp;
  unit_weight: UnitWeight;
  sweat_rate_l_per_hr: number | null;
  sweat_rate_updated_at: string | null;
  onboarded: boolean;
}

export interface Shoe {
  id: string;
  user_id: string;
  nickname: string;
  brand: string | null;
  model: string | null;
  shoe_type: ShoeType;
  starting_km: number;
  lifespan_km: number;
  purchase_date: string | null;
  status: "active" | "retired";
  created_at: string;
}

export interface ShoeWithMileage extends Shoe {
  total_km: number;
  completed_runs: number;
}

export interface Run {
  id: string;
  user_id: string;
  run_date: string;
  run_type: RunType;
  terrain: Terrain;
  planned_distance_km: number;
  planned_pace_sec_per_km: number | null;
  temp_c: number | null;
  feels_like_c: number | null;
  conditions: Conditions | null;
  wind: Wind | null;
  humidity: Humidity | null;
  time_of_day: TimeOfDay | null;
  planned_shoe_id: string | null;
  status: "planned" | "completed";
  actual_distance_km: number | null;
  actual_duration_sec: number | null;
  actual_shoe_id: string | null;
  feel: "great" | "good" | "ok" | "tough" | "bad" | null;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
}

/** Everything the rule engine needs to know about one run (metric). */
export interface RunContext {
  runType: RunType;
  distanceKm: number | null;
  paceSecPerKm: number | null;
  durationMin: number | null;
  terrain: Terrain;
  tempC: number | null;
  feelsLikeC: number | null;
  conditions: Conditions | null;
  wind: Wind | null;
  humidity: Humidity | null;
  timeOfDay: TimeOfDay | null;
}

/** Minimal runner profile the engine uses. Fields may be null if unset. */
export type RunnerProfile = Pick<
  Profile,
  | "weight_kg"
  | "experience_level"
  | "pronation"
  | "arch_type"
  | "thermal_tendency"
  | "sweat_level"
  | "stomach_sensitivity"
  | "caffeine_tolerance"
  | "dietary"
  | "sweat_rate_l_per_hr"
  | "unit_distance"
  | "unit_temp"
  | "unit_weight"
  | "terrain"
  | "typical_pace_sec_per_km"
>;

export const DEFAULT_PROFILE: RunnerProfile = {
  weight_kg: null,
  experience_level: null,
  pronation: null,
  arch_type: null,
  thermal_tendency: "neutral",
  sweat_level: "moderate",
  stomach_sensitivity: "low",
  caffeine_tolerance: "moderate",
  dietary: [],
  sweat_rate_l_per_hr: null,
  unit_distance: "mi",
  unit_temp: "F",
  unit_weight: "lb",
  terrain: "road",
  typical_pace_sec_per_km: null,
};
