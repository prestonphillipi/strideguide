"use client";
import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { saveRun } from "@/lib/actions/runs";
import type { ActionState } from "@/lib/actions/helpers";
import type { RunDraft } from "@/lib/draft";
import type { ShoeWithMileage, UnitDistance, UnitTemp } from "@/lib/types";
import { RunFields } from "./RunFields";
import { FormMessage } from "./ui";

export function RunForm({
  initial,
  runId,
  ud,
  ut,
  shoes,
  fallbackPace,
}: {
  initial: RunDraft;
  runId?: string;
  ud: UnitDistance;
  ut: UnitTemp;
  shoes: ShoeWithMileage[];
  fallbackPace?: number | null;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveRun, null);
  const [draft, setDraft] = useState(initial);
  return (
    <form action={action} className="card space-y-5">
      {runId && <input type="hidden" name="id" value={runId} />}
      <input type="hidden" name="unit_distance" value={ud} />
      <input type="hidden" name="unit_temp" value={ut} />
      <RunFields draft={draft} setDraft={setDraft} ud={ud} ut={ut} shoes={shoes} fallbackPace={fallbackPace} />
      <FormMessage state={state} />
      <div className="flex justify-end">
        <button className="btn-primary px-6" disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {runId ? "Save changes" : "Save run & see recommendations"}
        </button>
      </div>
    </form>
  );
}
