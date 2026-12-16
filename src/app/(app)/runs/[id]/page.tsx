import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Gauge, MapPin, Pencil, Route, Thermometer, Wind } from "lucide-react";
import { CompleteRunForm } from "@/components/CompleteRunForm";
import { RunActions } from "@/components/RunActions";
import { RunRecommendations } from "@/components/RunRecommendations";
import { Badge } from "@/components/ui";
import { contextFromRun } from "@/lib/engine/common";
import { getRun, getShoes } from "@/lib/data";
import { CONDITIONS, FEELS, HUMIDITIES, RUN_TYPES, TERRAINS, TIMES_OF_DAY, WINDS, labelOf } from "@/lib/options";
import { getProfile } from "@/lib/supabase/server";
import { fmtDistance, fmtDuration, fmtPace, fmtTemp } from "@/lib/units";

export const metadata: Metadata = { title: "Run" };

function Tile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{icon}{label}</p>
      <p className="mt-0.5 font-display text-lg font-bold">{value}</p>
    </div>
  );
}

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [profile, shoes, run] = await Promise.all([getProfile(), getShoes(), getRun(id)]);
  if (!run) notFound();
  const ud = profile.unit_distance;
  const ut = profile.unit_temp;
  const ctx = contextFromRun(run, profile.typical_pace_sec_per_km);
  const done = run.status === "completed";
  const shoe = shoes.find((s) => s.id === (done ? run.actual_shoe_id : run.planned_shoe_id));
  const date = new Date(run.run_date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const weather = [
    run.conditions && labelOf(CONDITIONS, run.conditions),
    run.wind && `${labelOf(WINDS, run.wind)} wind`,
    run.humidity && `${labelOf(HUMIDITIES, run.humidity)} humidity`,
    run.time_of_day && labelOf(TIMES_OF_DAY, run.time_of_day),
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <Link href="/runs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-accent"><ArrowLeft className="h-4 w-4" /> All runs</Link>

      <div className="card animate-rise">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-muted">{date}</p>
            <h1 className="mt-1 flex flex-wrap items-center gap-3 text-3xl font-extrabold">
              {labelOf(RUN_TYPES, run.run_type)}
              {done ? <Badge tone="good">Completed</Badge> : <Badge tone="accent">Planned</Badge>}
            </h1>
            {weather.length > 0 && <p className="mt-1 text-sm text-muted">{weather.join(" · ")}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/runs/${run.id}/edit`} className="btn-secondary"><Pencil className="h-4 w-4" /> Edit</Link>
            <RunActions id={run.id} completed={done} />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Tile icon={<Route className="h-3.5 w-3.5" />} label={done ? "Distance" : "Planned"} value={fmtDistance(ctx.distanceKm, ud, 2)} />
          <Tile icon={<Clock className="h-3.5 w-3.5" />} label={done ? "Time" : "Est. time"} value={ctx.durationMin ? fmtDuration(done && run.actual_duration_sec ? run.actual_duration_sec : ctx.durationMin * 60) : "—"} />
          <Tile icon={<Gauge className="h-3.5 w-3.5" />} label="Pace" value={done && run.actual_duration_sec && run.actual_distance_km ? fmtPace(run.actual_duration_sec / run.actual_distance_km, ud) : fmtPace(run.planned_pace_sec_per_km, ud)} />
          <Tile icon={<Thermometer className="h-3.5 w-3.5" />} label="Temp" value={fmtTemp(run.temp_c, ut)} />
          <Tile icon={<Wind className="h-3.5 w-3.5" />} label="Feels like" value={fmtTemp(run.feels_like_c ?? run.temp_c, ut)} />
          <Tile icon={<MapPin className="h-3.5 w-3.5" />} label="Terrain" value={labelOf(TERRAINS, run.terrain)} />
        </div>
        {shoe && <p className="mt-4 text-sm text-muted">Shoes: <span className="font-semibold text-ink">{shoe.nickname}</span></p>}
        {done && (run.feel || run.notes) && (
          <div className="mt-4 rounded-xl border border-line p-3 text-sm">
            {run.feel && <p><span className="font-semibold">Felt:</span> {labelOf(FEELS, run.feel)}</p>}
            {run.notes && <p className="mt-1 whitespace-pre-wrap text-muted">{run.notes}</p>}
          </div>
        )}
      </div>

      {!done && <CompleteRunForm run={run} shoes={shoes} ud={ud} />}

      <section>
        <h2 className="section-title mb-3">Recommendations for this run</h2>
        <RunRecommendations key={run.status} ctx={ctx} profile={profile} shoes={shoes} runId={run.id} completed={done} />
      </section>
    </div>
  );
}
