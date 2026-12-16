import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HeartPulse, Shirt, Sparkles, UtensilsCrossed } from "lucide-react";
import { GuideForm, type GuideKind } from "@/components/GuideForm";
import { PageHeader } from "@/components/ui";
import { emptyDraft, paramsToDraft, runToDraft } from "@/lib/draft";
import { getRun, getShoes, getUpcomingRuns, todayISO } from "@/lib/data";
import { SORE_AREAS, type BodyArea, type RoutinePhase } from "@/lib/engine/exercises";
import { getProfile } from "@/lib/supabase/server";

const META: Record<GuideKind, { title: string; subtitle: string; icon: React.ReactNode }> = {
  shoes: { title: "Shoe Guide", subtitle: "Pick the best pair from your rotation for any workout.", icon: <Sparkles className="h-5 w-5" /> },
  clothing: { title: "Clothing Guide", subtitle: "Head-to-toe layering based on weather, effort and how you run.", icon: <Shirt className="h-5 w-5" /> },
  fueling: { title: "Fueling & Hydration", subtitle: "Pre-, during- and post-run nutrition based on sports-nutrition guidelines.", icon: <UtensilsCrossed className="h-5 w-5" /> },
  recovery: { title: "Recovery Guide", subtitle: "Warm-ups, cooldowns and rest-day routines built around you.", icon: <HeartPulse className="h-5 w-5" /> },
};

const isKind = (k: string): k is GuideKind => k in META;

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }): Promise<Metadata> {
  const { kind } = await params;
  return { title: isKind(kind) ? META[kind].title : "Guide" };
}

export default async function GuidePage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { kind } = await params;
  if (!isKind(kind)) notFound();
  const sp = await searchParams;
  const [profile, shoes, upcoming, today] = await Promise.all([getProfile(), getShoes(), getUpcomingRuns(), todayISO()]);
  const ud = profile.unit_distance;
  const ut = profile.unit_temp;

  let draft = emptyDraft(today, profile.terrain ?? "road", profile.typical_pace_sec_per_km, ud);
  let runId: string | undefined;
  const runParam = typeof sp.run === "string" ? sp.run : undefined;
  if (runParam) {
    const run = upcoming.find((r) => r.id === runParam) ?? (await getRun(runParam));
    if (run) {
      draft = runToDraft(run, ud, ut);
      runId = run.id;
    }
  } else if (Object.keys(sp).length) {
    draft = paramsToDraft(draft, sp, ud, ut);
  } else if (upcoming[0] && kind !== "recovery") {
    draft = runToDraft(upcoming[0], ud, ut);
    runId = upcoming[0].id;
  }

  const phaseParam = typeof sp.phase === "string" ? sp.phase : undefined;
  const phase: RoutinePhase = phaseParam === "pre" || phaseParam === "rest" || phaseParam === "post" ? phaseParam : "post";
  const soreParam = typeof sp.sore === "string" ? sp.sore.split(",") : [];
  const sore = soreParam.filter((s) => SORE_AREAS.some((a) => a.value === s)) as BodyArea[];

  const m = META[kind];
  return (
    <div>
      <PageHeader title={m.title} subtitle={m.subtitle} icon={m.icon} />
      <GuideForm
        key={JSON.stringify(sp)}
        kind={kind}
        profile={profile}
        shoes={shoes}
        upcoming={upcoming}
        initialDraft={draft}
        initialRunId={runId}
        initialPhase={phase}
        initialSore={sore}
      />
    </div>
  );
}
