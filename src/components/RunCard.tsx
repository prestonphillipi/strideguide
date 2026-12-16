import Link from "next/link";
import { ChevronRight, CloudRain, CloudSnow, Cloud, CloudFog, CloudLightning, Sun, Thermometer } from "lucide-react";
import { RUN_TYPES, FEELS, labelOf } from "@/lib/options";
import type { Profile, Run } from "@/lib/types";
import { durationMinutes } from "@/lib/engine/common";
import { fmtDistance, fmtDuration, fmtPace, fmtTemp } from "@/lib/units";
import { Badge } from "./ui";

const WX = { sunny: Sun, cloudy: Cloud, rain: CloudRain, snow: CloudSnow, thunderstorm: CloudLightning, fog: CloudFog };

export function RunCard({ run, profile }: { run: Run; profile: Profile }) {
  const d = new Date(run.run_date + "T12:00:00");
  const done = run.status === "completed";
  const ud = profile.unit_distance;
  const dist = done && run.actual_distance_km ? run.actual_distance_km : run.planned_distance_km;
  const durSec = done && run.actual_duration_sec ? run.actual_duration_sec : (durationMinutes(run.planned_distance_km, run.planned_pace_sec_per_km ?? profile.typical_pace_sec_per_km) ?? 0) * 60;
  const pace = done && run.actual_duration_sec && run.actual_distance_km ? run.actual_duration_sec / run.actual_distance_km : run.planned_pace_sec_per_km;
  const Wx = run.conditions ? WX[run.conditions] : Thermometer;
  return (
    <Link href={`/runs/${run.id}`} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-accent/40">
      <div className={`flex w-14 shrink-0 flex-col items-center rounded-xl py-2 ${done ? "bg-good/10 text-good" : "bg-accent-soft text-accent"}`}>
        <span className="text-[11px] font-bold uppercase">{d.toLocaleDateString("en-US", { month: "short" })}</span>
        <span className="font-display text-xl font-bold leading-none">{d.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">{labelOf(RUN_TYPES, run.run_type)}</p>
          {done ? <Badge tone="good">Completed</Badge> : <Badge tone="accent">Planned</Badge>}
          {done && run.feel && <Badge>{labelOf(FEELS, run.feel)}</Badge>}
        </div>
        <p className="mt-0.5 text-sm text-muted">
          <span className="font-semibold text-ink">{fmtDistance(dist, ud)}</span>
          {durSec > 0 && <> · {done ? "" : "~"}{fmtDuration(durSec)}</>}
          {pace ? <> · {fmtPace(pace, ud)}</> : null}
        </p>
      </div>
      {run.temp_c != null && (
        <div className="hidden items-center gap-1.5 text-sm text-muted sm:flex">
          <Wx className="h-4 w-4" /> {fmtTemp(run.feels_like_c ?? run.temp_c, profile.unit_temp)}
        </div>
      )}
      <ChevronRight className="h-5 w-5 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
    </Link>
  );
}
