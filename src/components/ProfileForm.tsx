"use client";
import { useActionState, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { saveProfile } from "@/lib/actions/profile";
import type { ActionState } from "@/lib/actions/helpers";
import {
  ARCH_TYPES, CAFFEINE, DIETARY, EXPERIENCE, FOOT_STRIKES, GENDERS, GOALS, PRONATIONS, SENSITIVITY, SWEAT_LEVELS, TERRAINS, THERMAL,
} from "@/lib/options";
import type { Profile, UnitDistance, UnitTemp, UnitWeight } from "@/lib/types";
import { fmtClock, paceToDisplaySec, toDisplayDistance, toDisplayWeight } from "@/lib/units";
import { ChipCheckbox, ChipRadio, Field, FormMessage, Select } from "./ui";

function Section({ title, desc, children, privateNote }: { title: string; desc: string; children: React.ReactNode; privateNote?: boolean }) {
  return (
    <section className="card animate-rise">
      <div className="mb-4">
        <h2 className="section-title flex items-center gap-2">
          {title}
          {privateNote && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-muted">
              <Lock className="h-3 w-3" /> Optional · private
            </span>
          )}
        </h2>
        <p className="text-sm text-muted">{desc}</p>
      </div>
      {children}
    </section>
  );
}

export function ProfileForm({ profile, from }: { profile: Profile; from?: "onboarding" }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveProfile, null);
  const [ud, setUd] = useState<UnitDistance>(profile.unit_distance);
  const [uw, setUw] = useState<UnitWeight>(profile.unit_weight);
  const [ut, setUt] = useState<UnitTemp>(profile.unit_temp);

  const totalIn = profile.height_cm ? Math.round(profile.height_cm / 2.54) : null;

  return (
    <form action={action} className="space-y-5">
      {from && <input type="hidden" name="from" value={from} />}

      <Section title="Units" desc="Choose how StrideGuide shows distances, temperatures and weights.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Distance">
            <ChipRadio name="unit_distance" options={[{ value: "mi", label: "Miles" }, { value: "km", label: "Kilometers" }]} value={ud} onChange={(v) => setUd(v as UnitDistance)} />
          </Field>
          <Field label="Temperature">
            <ChipRadio name="unit_temp" options={[{ value: "F", label: "°F" }, { value: "C", label: "°C" }]} value={ut} onChange={(v) => setUt(v as UnitTemp)} />
          </Field>
          <Field label="Weight">
            <ChipRadio name="unit_weight" options={[{ value: "lb", label: "Pounds" }, { value: "kg", label: "Kilograms" }]} value={uw} onChange={(v) => setUw(v as UnitWeight)} />
          </Field>
        </div>
      </Section>

      <Section title="Basics" desc="Weight is used to scale fueling and hydration amounts." privateNote>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Name" htmlFor="display_name" className="sm:col-span-2 lg:col-span-1">
            <input id="display_name" name="display_name" className="input" defaultValue={profile.display_name ?? ""} required />
          </Field>
          <Field label="Age" htmlFor="age">
            <input id="age" name="age" type="number" min={10} max={100} className="input" defaultValue={profile.age ?? ""} />
          </Field>
          <Field label="Gender" htmlFor="gender">
            <Select name="gender" options={GENDERS} defaultValue={profile.gender} placeholder="Prefer not to say" />
          </Field>
          <Field label={`Weight (${uw})`} htmlFor="weight">
            <input
              id="weight"
              name="weight"
              type="number"
              step="0.1"
              min={0}
              className="input"
              key={uw}
              defaultValue={profile.weight_kg ? toDisplayWeight(profile.weight_kg, uw) : ""}
            />
          </Field>
          {uw === "lb" ? (
            <Field label="Height (ft / in)" className="sm:col-span-2 lg:col-span-1">
              <div className="flex gap-2">
                <input name="height_ft" type="number" min={3} max={8} className="input" placeholder="ft" defaultValue={totalIn ? Math.floor(totalIn / 12) : ""} aria-label="Height feet" />
                <input name="height_in" type="number" min={0} max={11} className="input" placeholder="in" defaultValue={totalIn ? totalIn % 12 : ""} aria-label="Height inches" />
              </div>
            </Field>
          ) : (
            <Field label="Height (cm)" htmlFor="height_cm">
              <input id="height_cm" name="height_cm" type="number" min={100} max={250} className="input" defaultValue={profile.height_cm ?? ""} />
            </Field>
          )}
        </div>
      </Section>

      <Section title="Experience" desc="Helps tailor fueling and estimate how long your runs take.">
        <div className="space-y-4">
          <Field label="Experience level">
            <ChipRadio name="experience_level" options={EXPERIENCE} defaultValue={profile.experience_level} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Average weekly distance (${ud})`} htmlFor="weekly_distance">
              <input
                id="weekly_distance"
                name="weekly_distance"
                type="number"
                step="0.1"
                min={0}
                className="input"
                key={`w-${ud}`}
                defaultValue={profile.weekly_distance_km ? toDisplayDistance(profile.weekly_distance_km, ud) : ""}
              />
            </Field>
            <Field label={`Typical easy pace (min per ${ud})`} htmlFor="typical_pace" hint="Format m:ss, e.g. 9:45">
              <input
                id="typical_pace"
                name="typical_pace"
                className="input"
                placeholder="9:45"
                inputMode="numeric"
                key={`p-${ud}`}
                defaultValue={profile.typical_pace_sec_per_km ? fmtClock(paceToDisplaySec(profile.typical_pace_sec_per_km, ud)) : ""}
              />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Goals" desc="Your race goal sets the default distance for race-day questions.">
        <div className="space-y-4">
          <Field label="Primary goal">
            <ChipRadio name="goal" options={GOALS} defaultValue={profile.goal} />
          </Field>
          <Field label="Target race date (optional)" htmlFor="target_race_date" className="max-w-xs">
            <input id="target_race_date" name="target_race_date" type="date" className="input" defaultValue={profile.target_race_date ?? ""} />
          </Field>
        </div>
      </Section>

      <Section title="Running style" desc="Used for shoe-category recommendations. “Unsure” is perfectly fine.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preferred terrain"><Select name="terrain" options={TERRAINS} defaultValue={profile.terrain} /></Field>
          <Field label="Foot strike"><Select name="foot_strike" options={FOOT_STRIKES} defaultValue={profile.foot_strike} /></Field>
          <Field label="Arch type"><Select name="arch_type" options={ARCH_TYPES} defaultValue={profile.arch_type} /></Field>
          <Field label="Pronation"><Select name="pronation" options={PRONATIONS} defaultValue={profile.pronation} /></Field>
        </div>
      </Section>

      <Section title="Comfort & sensitivities" desc="Personalizes clothing, hydration and fueling advice." privateNote>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Temperature tendency"><ChipRadio name="thermal_tendency" options={THERMAL} defaultValue={profile.thermal_tendency} /></Field>
          <Field label="Sweating level"><ChipRadio name="sweat_level" options={SWEAT_LEVELS} defaultValue={profile.sweat_level} /></Field>
          <Field label="Stomach sensitivity"><ChipRadio name="stomach_sensitivity" options={SENSITIVITY} defaultValue={profile.stomach_sensitivity} /></Field>
          <Field label="Caffeine tolerance"><ChipRadio name="caffeine_tolerance" options={CAFFEINE} defaultValue={profile.caffeine_tolerance} /></Field>
        </div>
      </Section>

      <Section title="Dietary preferences" desc="Food suggestions are filtered to match. Leave all unselected for no restrictions.">
        <ChipCheckbox name="dietary" options={DIETARY} defaultValues={profile.dietary} />
      </Section>

      <div className="sticky bottom-20 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface/90 p-3 backdrop-blur md:bottom-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1"><FormMessage state={state} /></div>
        <button className="btn-primary px-6" disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {from ? "Save & continue" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
