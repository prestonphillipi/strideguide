"use client";
import { useState, useTransition } from "react";
import { Droplets, Loader2, Save } from "lucide-react";
import { saveSweatRate } from "@/lib/actions/profile";
import type { ActionState } from "@/lib/actions/helpers";
import { calcSweatRate } from "@/lib/engine/fueling";
import type { UnitWeight } from "@/lib/types";
import { fromDisplayWeight } from "@/lib/units";
import { Field, FormMessage, WarningList } from "./ui";

export function SweatRateCalc({ uw, current }: { uw: UnitWeight; current: number | null }) {
  const [v, setV] = useState({ pre: "", post: "", fluid: "", urine: "", minutes: "" });
  const [fluidUnit, setFluidUnit] = useState<"oz" | "ml">(uw === "lb" ? "oz" : "ml");
  const [msg, setMsg] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const toL = (s: string) => {
    const n = parseFloat(s);
    if (!(n >= 0)) return 0;
    return fluidUnit === "oz" ? n * 0.0295735 : n / 1000;
  };
  const pre = parseFloat(v.pre);
  const post = parseFloat(v.post);
  const result =
    pre > 0 && post > 0 && parseFloat(v.minutes) > 0
      ? calcSweatRate({
          preKg: fromDisplayWeight(pre, uw),
          postKg: fromDisplayWeight(post, uw),
          fluidL: toL(v.fluid),
          urineL: toL(v.urine),
          durationMin: parseFloat(v.minutes),
        })
      : null;
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="card space-y-4">
        <p className="section-title">Your test run</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Weight before (${uw})`} htmlFor="pre"><input id="pre" type="number" step="0.1" className="input" value={v.pre} onChange={set("pre")} /></Field>
          <Field label={`Weight after (${uw})`} htmlFor="post"><input id="post" type="number" step="0.1" className="input" value={v.post} onChange={set("post")} /></Field>
          <Field label="Run duration (minutes)" htmlFor="minutes"><input id="minutes" type="number" className="input" value={v.minutes} onChange={set("minutes")} /></Field>
          <Field label="Fluid units">
            <div className="flex gap-2">
              {(["oz", "ml"] as const).map((u) => (
                <button key={u} type="button" aria-pressed={fluidUnit === u} onClick={() => setFluidUnit(u)} className="chip">{u === "oz" ? "fl oz" : "ml"}</button>
              ))}
            </div>
          </Field>
          <Field label={`Fluid drunk during (${fluidUnit === "oz" ? "fl oz" : "ml"})`} htmlFor="fluid"><input id="fluid" type="number" className="input" value={v.fluid} onChange={set("fluid")} placeholder="0" /></Field>
          <Field label={`Urine during (${fluidUnit === "oz" ? "fl oz" : "ml"}, est.)`} htmlFor="urine" hint="Usually 0"><input id="urine" type="number" className="input" value={v.urine} onChange={set("urine")} placeholder="0" /></Field>
        </div>
        <div className="rounded-xl bg-surface-2 p-3 text-sm text-muted">
          <p className="font-semibold text-ink">How to test</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            <li>Weigh yourself in minimal clothing right before a 45–60 minute run.</li>
            <li>Note everything you drink (and any bathroom stops).</li>
            <li>Towel off and weigh yourself again right after.</li>
          </ol>
        </div>
      </div>
      <div className="space-y-4">
        <div className="card text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-info/10 text-info"><Droplets className="h-6 w-6" /></div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-muted">Estimated sweat rate</p>
          <p className="font-display text-5xl font-extrabold">{result && result.lPerHr > 0 ? result.lPerHr.toFixed(2) : "—"}<span className="ml-1 text-xl text-muted">L/hr</span></p>
          {result && result.lPerHr > 0 && (
            <p className="mt-1 text-sm text-muted">
              ≈ {Math.round(result.lPerHr * 33.814)} fl oz per hour · total loss {result.totalLossL.toFixed(2)} L · {result.pctBodyWeightLost}% body weight
            </p>
          )}
          {current && <p className="mt-3 text-xs text-muted">Currently saved: {current.toFixed(2)} L/hr</p>}
          <button
            className="btn-primary mt-4"
            disabled={!result || result.lPerHr <= 0 || pending}
            onClick={() => start(async () => setMsg(await saveSweatRate(result!.lPerHr)))}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save to my profile
          </button>
          <div className="mt-3"><FormMessage state={msg} /></div>
        </div>
        {result && <WarningList warnings={result.flags.map((f) => ({ level: "caution" as const, text: f }))} />}
        <div className="card text-sm text-muted">
          <p className="font-semibold text-ink">Formula</p>
          <p className="mt-1">(weight before − weight after + fluid drunk − urine) ÷ hours. 1 kg of weight lost ≈ 1 L of sweat.</p>
          <p className="mt-2">Your saved rate is used to set hourly fluid targets in the Fueling guide. We aim to replace about 50–80% of losses and never more than you sweat, to avoid over-drinking.</p>
          <p className="mt-2 text-xs">General guidance, not medical advice.</p>
        </div>
      </div>
    </div>
  );
}
