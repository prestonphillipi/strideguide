"use client";
import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { completeRun } from "@/lib/actions/runs";
import type { ActionState } from "@/lib/actions/helpers";
import { FEELS, SHOE_TYPES, labelOf } from "@/lib/options";
import type { Run, ShoeWithMileage, UnitDistance } from "@/lib/types";
import { toDisplayDistance } from "@/lib/units";
import { ChipRadio, Field, FormMessage, Select } from "./ui";

export function CompleteRunForm({ run, shoes, ud }: { run: Run; shoes: ShoeWithMileage[]; ud: UnitDistance }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(completeRun, null);
  return (
    <form action={action} className="card space-y-4 border-good/40">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-good" />
        <h2 className="section-title">Mark as completed</h2>
      </div>
      <input type="hidden" name="id" value={run.id} />
      <input type="hidden" name="unit_distance" value={ud} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={`Actual distance (${ud})`} htmlFor="actual_distance">
          <input id="actual_distance" name="actual_distance" type="number" step="0.01" min={0} className="input" defaultValue={toDisplayDistance(Number(run.planned_distance_km), ud)} required />
        </Field>
        <Field label="Time (h:mm:ss or mm:ss)" htmlFor="actual_duration">
          <input id="actual_duration" name="actual_duration" className="input" placeholder="52:30" required />
        </Field>
        <Field label="Shoes worn" htmlFor="actual_shoe_id">
          <Select
            name="actual_shoe_id"
            options={shoes.filter((s) => s.status === "active" || s.id === run.planned_shoe_id).map((s) => ({ value: s.id, label: `${s.nickname} · ${labelOf(SHOE_TYPES, s.shoe_type)}` }))}
            defaultValue={run.planned_shoe_id}
            placeholder="Not tracked"
          />
        </Field>
      </div>
      <Field label="How did it feel?">
        <ChipRadio name="feel" options={FEELS} />
      </Field>
      <Field label="Notes (optional)" htmlFor="notes">
        <textarea id="notes" name="notes" rows={3} maxLength={1000} className="input" placeholder="Legs felt fresh, windy on the way back…" />
      </Field>
      <FormMessage state={state} />
      <div className="flex justify-end">
        <button className="btn-primary" disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Log run
        </button>
      </div>
    </form>
  );
}
