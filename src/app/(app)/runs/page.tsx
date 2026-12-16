import type { Metadata } from "next";
import Link from "next/link";
import { Activity, CalendarClock, History, Plus } from "lucide-react";
import { RunCard } from "@/components/RunCard";
import { EmptyState, PageHeader } from "@/components/ui";
import { getRuns, todayISO } from "@/lib/data";
import { getProfile } from "@/lib/supabase/server";
import { fmtDistance, fmtDuration } from "@/lib/units";

export const metadata: Metadata = { title: "Runs" };

export default async function RunsPage() {
  const [profile, runs, today] = await Promise.all([getProfile(), getRuns(), todayISO()]);
  const planned = runs.filter((r) => r.status === "planned").sort((a, b) => a.run_date.localeCompare(b.run_date));
  const upcoming = planned.filter((r) => r.run_date >= today);
  const missed = planned.filter((r) => r.run_date < today);
  const history = runs.filter((r) => r.status === "completed");
  const totalKm = history.reduce((s, r) => s + (r.actual_distance_km ?? 0), 0);
  const totalSec = history.reduce((s, r) => s + (r.actual_duration_sec ?? 0), 0);

  return (
    <div>
      <PageHeader
        title="Runs"
        subtitle="Plan runs, get recommendations, and log what you did."
        icon={<Activity className="h-5 w-5" />}
        actions={<Link href="/runs/new" className="btn-primary"><Plus className="h-4 w-4" /> Plan a run</Link>}
      />
      {runs.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-6 w-6" />}
          title="No runs yet"
          text="Plan your next run to get shoe, clothing, fueling and recovery recommendations for it."
          action={<Link href="/runs/new" className="btn-primary"><Plus className="h-4 w-4" /> Plan a run</Link>}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="space-y-3">
            <h2 className="section-title flex items-center gap-2"><CalendarClock className="h-5 w-5 text-accent" /> Upcoming</h2>
            {upcoming.length ? upcoming.map((r) => <RunCard key={r.id} run={r} profile={profile} />) : <p className="card text-sm text-muted">No upcoming runs planned.</p>}
            {missed.length > 0 && (
              <>
                <h3 className="pt-3 text-sm font-bold text-muted">Past planned runs: log them or delete them</h3>
                {missed.map((r) => <RunCard key={r.id} run={r} profile={profile} />)}
              </>
            )}
          </section>
          <section className="space-y-3">
            <h2 className="section-title flex items-center gap-2"><History className="h-5 w-5 text-accent" /> History</h2>
            {history.length > 0 && (
              <div className="card grid grid-cols-3 gap-3 p-4 text-center">
                <div><p className="font-display text-2xl font-bold">{history.length}</p><p className="text-xs text-muted">Runs</p></div>
                <div><p className="font-display text-2xl font-bold">{fmtDistance(totalKm, profile.unit_distance, 1)}</p><p className="text-xs text-muted">Distance</p></div>
                <div><p className="font-display text-2xl font-bold">{fmtDuration(totalSec)}</p><p className="text-xs text-muted">Time</p></div>
              </div>
            )}
            {history.length ? history.map((r) => <RunCard key={r.id} run={r} profile={profile} />) : <p className="card text-sm text-muted">Completed runs will show up here.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
