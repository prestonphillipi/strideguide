import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUp, CalendarClock, Flame, Footprints, MessageCircle, Plus, Route, Shirt, Timer, UserCog } from "lucide-react";
import { RunCard } from "@/components/RunCard";
import { ShoeMileage } from "@/components/ShoeManager";
import { Badge } from "@/components/ui";
import { getRuns, getShoes, todayISO } from "@/lib/data";
import { contextFromRun } from "@/lib/engine/common";
import { recommendClothing } from "@/lib/engine/clothing";
import { recommendShoe, wearStatus } from "@/lib/engine/shoes";
import { suggestQuestions } from "@/lib/engine/ask/respond";
import { GUIDES } from "@/lib/nav";
import { RUN_TYPES, labelOf } from "@/lib/options";
import { getProfile } from "@/lib/supabase/server";
import { fmtDistance, fmtDuration, fmtPace, kmToMi } from "@/lib/units";

export const metadata: Metadata = { title: "Dashboard" };

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function startOfWeek(iso: string) {
  const d = new Date(iso + "T12:00:00");
  const day = (d.getDay() + 6) % 7; // Monday = 0
  return addDays(iso, -day);
}

export default async function Dashboard() {
  const [profile, shoes, runs, today] = await Promise.all([getProfile(), getShoes(), getRuns(), todayISO()]);
  const ud = profile.unit_distance;
  const completed = runs.filter((r) => r.status === "completed");
  const upcoming = runs.filter((r) => r.status === "planned" && r.run_date >= today).sort((a, b) => a.run_date.localeCompare(b.run_date));
  const next = upcoming[0];

  const weekStart = startOfWeek(today);
  const monthStart = today.slice(0, 8) + "01";
  const sumKm = (from: string) => completed.filter((r) => r.run_date >= from && r.run_date <= today).reduce((s, r) => s + (r.actual_distance_km ?? 0), 0);
  const weekKm = sumKm(weekStart);
  const monthKm = sumKm(monthStart);
  const totalSec = completed.reduce((s, r) => s + (r.actual_duration_sec ?? 0), 0);
  const totalKm = completed.reduce((s, r) => s + (r.actual_distance_km ?? 0), 0);
  const avgPace = totalKm > 0 ? totalSec / totalKm : null;

  // Last 8 weeks of distance
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(weekStart, -7 * (7 - i));
    const end = addDays(start, 6);
    const km = completed.filter((r) => r.run_date >= start && r.run_date <= end).reduce((s, r) => s + (r.actual_distance_km ?? 0), 0);
    return { start, km };
  });
  const maxKm = Math.max(1, ...weeks.map((w) => w.km));
  const toUnit = (km: number) => (ud === "mi" ? kmToMi(km) : km);

  const active = shoes.filter((s) => s.status === "active").sort((a, b) => b.total_km / b.lifespan_km - a.total_km / a.lifespan_km);
  const alerts = active.filter((s) => wearStatus(s.total_km, s.lifespan_km).status !== "good");
  const nextCtx = next ? contextFromRun(next, profile.typical_pace_sec_per_km) : null;
  const nextShoe = nextCtx ? recommendShoe(nextCtx.runType, nextCtx.terrain, shoes, profile) : null;
  const nextClothes = nextCtx ? recommendClothing(nextCtx, profile) : null;
  const suggestions = suggestQuestions({ shoes, upcomingRuns: upcoming }).slice(0, 4);
  const profileIncomplete = !profile.weight_kg || !profile.experience_level || !profile.typical_pace_sec_per_km;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 animate-rise">
        <div>
          <p className="text-sm font-semibold text-muted">{new Date(today + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{greet}, {profile.display_name?.split(" ")[0] ?? "runner"} 👋</h1>
        </div>
        <Link href="/runs/new" className="btn-primary"><Plus className="h-4 w-4" /> Plan a run</Link>
      </div>

      {profileIncomplete && (
        <Link href="/profile" className="card flex items-center gap-3 border-accent/40 bg-accent-soft/60 p-4 transition hover:border-accent">
          <UserCog className="h-5 w-5 shrink-0 text-accent" />
          <p className="flex-1 text-sm"><span className="font-semibold">Finish your profile</span> to personalize recommendations: weight, experience and typical pace make fueling and duration estimates much more accurate.</p>
          <ArrowRight className="h-4 w-4 text-accent" />
        </Link>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: Route, label: "This week", value: fmtDistance(weekKm, ud) },
          { icon: Flame, label: "This month", value: fmtDistance(monthKm, ud) },
          { icon: Timer, label: "Total time", value: fmtDuration(totalSec) },
          { icon: Footprints, label: "Avg pace", value: avgPace ? fmtPace(avgPace, ud) : "—" },
        ].map(({ icon: Icon, label, value }, i) => (
          <div key={label} className="card p-4 animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><Icon className="h-3.5 w-3.5 text-accent" />{label}</p>
            <p className="stat-num mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Next run */}
          <section className="card overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <p className="section-title flex items-center gap-2"><CalendarClock className="h-5 w-5 text-accent" /> Next run</p>
              <Link href="/runs" className="text-sm font-semibold text-accent hover:underline">All runs</Link>
            </div>
            {next && nextCtx ? (
              <div className="p-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted">{new Date(next.run_date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</p>
                    <p className="font-display text-3xl font-bold">{fmtDistance(next.planned_distance_km, ud)} <span className="text-lg text-muted">{labelOf(RUN_TYPES, next.run_type)}</span></p>
                  </div>
                  <Link href={`/runs/${next.id}`} className="btn-secondary">Full recommendations <ArrowRight className="h-4 w-4" /></Link>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="flex gap-3 rounded-xl bg-surface-2 p-3">
                    <Footprints className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                    <div><p className="text-xs font-semibold uppercase text-muted">Shoes</p><p className="text-sm font-semibold">{nextShoe?.pick ? nextShoe.pick.nickname : "Add shoes for a pick"}</p></div>
                  </div>
                  <div className="flex gap-3 rounded-xl bg-surface-2 p-3">
                    <Shirt className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                    <div>
                      <p className="text-xs font-semibold uppercase text-muted">Dress for</p>
                      <p className="text-sm font-semibold">
                        {nextClothes ? `${profile.unit_temp === "F" ? `${nextClothes.dressForF}°F` : `${Math.round(((nextClothes.dressForF - 32) * 5) / 9)}°C`} · ${nextClothes.bandLabel}` : "Add a temperature"}
                      </p>
                    </div>
                  </div>
                </div>
                {upcoming.length > 1 && (
                  <div className="mt-4 space-y-2">
                    <p className="label">Coming up</p>
                    {upcoming.slice(1, 3).map((r) => <RunCard key={r.id} run={r} profile={profile} />)}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center">
                <p className="text-muted">No upcoming runs planned.</p>
                <Link href="/runs/new" className="btn-primary mt-3"><Plus className="h-4 w-4" /> Plan your next run</Link>
              </div>
            )}
          </section>

          {/* Weekly chart */}
          <section className="card">
            <div className="mb-4 flex items-center justify-between">
              <p className="section-title">Weekly distance</p>
              <p className="text-xs text-muted">Last 8 weeks · {ud}</p>
            </div>
            <div className="flex h-36 items-end gap-2">
              {weeks.map((w, i) => (
                <div key={w.start} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-muted">{w.km > 0 ? Math.round(toUnit(w.km)) : ""}</span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all ${i === weeks.length - 1 ? "bg-accent" : "bg-accent/35"}`}
                      style={{ height: `${Math.max(3, (w.km / maxKm) * 100)}%` }}
                      title={`${fmtDistance(w.km, ud)} week of ${w.start}`}
                    />
                  </div>
                  <span className="text-[10px] text-muted">{new Date(w.start + "T12:00:00").toLocaleDateString("en-US", { month: "numeric", day: "numeric" })}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent */}
          {completed.length > 0 && (
            <section className="space-y-3">
              <p className="section-title">Recent runs</p>
              {completed.slice(0, 3).map((r) => <RunCard key={r.id} run={r} profile={profile} />)}
            </section>
          )}
        </div>

        <div className="space-y-6">
          {/* Ask */}
          <section className="card bg-navy text-white dark:bg-surface-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-accent" />
              <p className="font-display text-lg font-bold">Ask StrideGuide</p>
            </div>
            <form action="/ask" className="mt-3 flex gap-2">
              <input name="q" className="input border-white/15 bg-white/10 text-white placeholder:text-white/50 dark:border-line dark:bg-surface" placeholder="Ask about gear, fuel, recovery…" aria-label="Ask StrideGuide" />
              <button className="btn-primary h-11 w-11 shrink-0 p-0" aria-label="Ask"><ArrowUp className="h-5 w-5" /></button>
            </form>
            <div className="mt-3 flex flex-col gap-1.5">
              {suggestions.map((q) => (
                <Link key={q} href={`/ask?q=${encodeURIComponent(q)}`} className="rounded-lg bg-white/5 px-3 py-2 text-sm text-white/85 transition hover:bg-white/10 dark:text-ink">
                  {q}
                </Link>
              ))}
            </div>
          </section>

          {/* Shoes */}
          <section className="card">
            <div className="mb-4 flex items-center justify-between">
              <p className="section-title">Shoe mileage</p>
              <Link href="/shoes" className="text-sm font-semibold text-accent hover:underline">Manage</Link>
            </div>
            {active.length === 0 ? (
              <div className="text-center">
                <p className="text-sm text-muted">Track mileage and get shoe picks for every run.</p>
                <Link href="/shoes" className="btn-secondary mt-3"><Plus className="h-4 w-4" /> Add shoes</Link>
              </div>
            ) : (
              <div className="space-y-4">
                {alerts.length > 0 && <Badge tone="warn">{alerts.length} pair{alerts.length > 1 ? "s" : ""} nearing replacement</Badge>}
                {active.slice(0, 4).map((s) => (
                  <div key={s.id}>
                    <p className="mb-1 text-sm font-semibold">{s.nickname}</p>
                    <ShoeMileage shoe={s} unit={ud} />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Guides */}
          <section className="grid grid-cols-2 gap-3">
            {GUIDES.slice(0, 4).map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="card flex flex-col items-start gap-2 p-4 transition hover:-translate-y-0.5 hover:border-accent/40">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent"><Icon className="h-4 w-4" /></div>
                <p className="text-sm font-semibold">{label}</p>
              </Link>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
