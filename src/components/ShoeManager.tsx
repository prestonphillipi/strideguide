"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Archive, ArchiveRestore, Footprints, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteShoe, saveShoe, setShoeStatus } from "@/lib/actions/shoes";
import type { ActionState } from "@/lib/actions/helpers";
import { SHOE_TYPES, labelOf } from "@/lib/options";
import { MILEAGE_GUIDELINE_NOTE, wearStatus } from "@/lib/engine/shoes";
import type { ShoeWithMileage, UnitDistance } from "@/lib/types";
import { fmtDistance, toDisplayDistance } from "@/lib/units";
import { Badge, EmptyState, Field, FormMessage, ProgressBar, Select } from "./ui";

export function ShoeMileage({ shoe, unit }: { shoe: ShoeWithMileage; unit: UnitDistance }) {
  const w = wearStatus(shoe.total_km, shoe.lifespan_km);
  const tone = w.status === "replace" ? "bad" : w.status === "plan" ? "warn" : "good";
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="font-semibold">
          {fmtDistance(shoe.total_km, unit, 0)} <span className="font-normal text-muted">/ {fmtDistance(shoe.lifespan_km, unit, 0)}</span>
        </span>
        <span className="text-xs font-semibold text-muted">{Math.round(w.pct)}%</span>
      </div>
      <ProgressBar pct={w.pct} tone={tone} label={`${shoe.nickname} mileage`} />
    </div>
  );
}

function ShoeForm({ unit, shoe, onDone }: { unit: UnitDistance; shoe?: ShoeWithMileage; onDone: () => void }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveShoe, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="card space-y-4 border-accent/40 animate-rise">
      <div className="flex items-center justify-between">
        <h2 className="section-title">{shoe ? `Edit ${shoe.nickname}` : "Add a shoe"}</h2>
        <button type="button" onClick={onDone} className="btn-ghost p-2" aria-label="Close"><X className="h-4 w-4" /></button>
      </div>
      {shoe && <input type="hidden" name="id" value={shoe.id} />}
      <input type="hidden" name="unit" value={unit} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Nickname" htmlFor="nickname">
          <input id="nickname" name="nickname" className="input" placeholder="e.g. Blue Cruisers" defaultValue={shoe?.nickname} required />
        </Field>
        <Field label="Brand" htmlFor="brand">
          <input id="brand" name="brand" className="input" placeholder="Brand" defaultValue={shoe?.brand ?? ""} />
        </Field>
        <Field label="Model" htmlFor="model">
          <input id="model" name="model" className="input" placeholder="Model" defaultValue={shoe?.model ?? ""} />
        </Field>
        <Field label="Shoe type" htmlFor="shoe_type">
          <Select name="shoe_type" options={SHOE_TYPES} defaultValue={shoe?.shoe_type} required />
        </Field>
        <Field label={`Starting mileage (${unit})`} htmlFor="starting" hint="Miles already on the shoe before tracking">
          <input id="starting" name="starting" type="number" min={0} step="0.1" className="input" defaultValue={shoe ? toDisplayDistance(shoe.starting_km, unit) : 0} />
        </Field>
        <Field label={`Expected lifespan (${unit})`} htmlFor="lifespan" hint={unit === "mi" ? "Typical: 300–500 mi" : "Typical: 500–800 km"}>
          <input id="lifespan" name="lifespan" type="number" min={1} step="1" className="input" defaultValue={shoe ? Math.round(toDisplayDistance(shoe.lifespan_km, unit)) : unit === "mi" ? 400 : 650} />
        </Field>
        <Field label="Purchase date" htmlFor="purchase_date">
          <input id="purchase_date" name="purchase_date" type="date" className="input" defaultValue={shoe?.purchase_date ?? ""} />
        </Field>
      </div>
      <FormMessage state={state?.error ? state : null} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onDone} className="btn-ghost">Cancel</button>
        <button className="btn-primary" disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {shoe ? "Save changes" : "Add shoe"}
        </button>
      </div>
    </form>
  );
}

function ShoeCard({ shoe, unit, onEdit }: { shoe: ShoeWithMileage; unit: UnitDistance; onEdit: () => void }) {
  const [pending, start] = useTransition();
  const w = wearStatus(shoe.total_km, shoe.lifespan_km);
  const retired = shoe.status === "retired";
  return (
    <div className={`card flex flex-col gap-4 animate-rise ${retired ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-soft text-accent"><Footprints className="h-5 w-5" /></div>
          <div>
            <p className="font-display text-lg font-bold leading-tight">{shoe.nickname}</p>
            <p className="text-sm text-muted">{[shoe.brand, shoe.model].filter(Boolean).join(" ") || "—"}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge tone="accent">{labelOf(SHOE_TYPES, shoe.shoe_type)}</Badge>
          {retired ? <Badge>Retired</Badge> : <Badge tone={w.status === "replace" ? "bad" : w.status === "plan" ? "warn" : "good"}>{w.label}</Badge>}
        </div>
      </div>
      <ShoeMileage shoe={shoe} unit={unit} />
      <p className="text-xs text-muted">
        {shoe.completed_runs} logged run{shoe.completed_runs === 1 ? "" : "s"}
        {shoe.purchase_date && ` · bought ${new Date(shoe.purchase_date + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" })}`}
      </p>
      {!retired && w.status !== "good" && (
        <p className="rounded-xl bg-warn/10 px-3 py-2 text-xs text-ink">
          {w.status === "replace" ? "Past its expected lifespan: inspect the midsole and tread, and consider replacing." : "Getting close to its expected lifespan. Start planning a replacement."}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
        <button onClick={onEdit} className="btn-ghost px-3 py-1.5"><Pencil className="h-4 w-4" /> Edit</button>
        <button
          onClick={() => start(() => setShoeStatus(shoe.id, retired ? "active" : "retired"))}
          className="btn-ghost px-3 py-1.5"
          disabled={pending}
        >
          {retired ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
          {retired ? "Reactivate" : "Retire"}
        </button>
        <button
          onClick={() => {
            if (confirm(`Delete ${shoe.nickname}? Logged runs stay in your history but will no longer count toward this shoe.`)) start(() => deleteShoe(shoe.id));
          }}
          className="btn-ghost ml-auto px-3 py-1.5 text-bad hover:text-bad"
          disabled={pending}
        >
          <Trash2 className="h-4 w-4" /> Delete
        </button>
      </div>
    </div>
  );
}

export function ShoeManager({ shoes, unit }: { shoes: ShoeWithMileage[]; unit: UnitDistance }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const active = shoes.filter((s) => s.status === "active");
  const retired = shoes.filter((s) => s.status === "retired");
  const done = () => setEditing(null);
  return (
    <div className="space-y-6">
      {editing === null && (
        <button onClick={() => setEditing("new")} className="btn-primary"><Plus className="h-4 w-4" /> Add shoe</button>
      )}
      {editing === "new" && <ShoeForm unit={unit} onDone={done} />}
      {shoes.length === 0 && editing !== "new" && (
        <EmptyState
          icon={<Footprints className="h-6 w-6" />}
          title="No shoes yet"
          text="Add the shoes you run in. StrideGuide will pick the right pair for each run and track mileage automatically."
        />
      )}
      {active.length > 0 && (
        <section>
          <h2 className="section-title mb-3">Active rotation <span className="text-muted">({active.length})</span></h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {active.map((s) =>
              editing === s.id ? (
                <div key={s.id} className="md:col-span-2 xl:col-span-3"><ShoeForm unit={unit} shoe={s} onDone={done} /></div>
              ) : (
                <ShoeCard key={s.id} shoe={s} unit={unit} onEdit={() => setEditing(s.id)} />
              ),
            )}
          </div>
        </section>
      )}
      {retired.length > 0 && (
        <section>
          <h2 className="section-title mb-3">Retired <span className="text-muted">({retired.length})</span></h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {retired.map((s) =>
              editing === s.id ? (
                <div key={s.id} className="md:col-span-2 xl:col-span-3"><ShoeForm unit={unit} shoe={s} onDone={done} /></div>
              ) : (
                <ShoeCard key={s.id} shoe={s} unit={unit} onEdit={() => setEditing(s.id)} />
              ),
            )}
          </div>
        </section>
      )}
      <p className="text-xs text-muted">{MILEAGE_GUIDELINE_NOTE}</p>
    </div>
  );
}
