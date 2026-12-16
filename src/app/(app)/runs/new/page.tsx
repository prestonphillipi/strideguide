import type { Metadata } from "next";
import { CalendarPlus } from "lucide-react";
import { RunForm } from "@/components/RunForm";
import { PageHeader } from "@/components/ui";
import { emptyDraft } from "@/lib/draft";
import { getShoes, todayISO } from "@/lib/data";
import { getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Plan a run" };

export default async function NewRunPage() {
  const [profile, shoes, today] = await Promise.all([getProfile(), getShoes(), todayISO()]);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Plan a run" subtitle="Enter the details and forecast, and StrideGuide will tailor recommendations to it." icon={<CalendarPlus className="h-5 w-5" />} />
      <RunForm
        initial={emptyDraft(today, profile.terrain ?? "road", profile.typical_pace_sec_per_km, profile.unit_distance)}
        ud={profile.unit_distance}
        ut={profile.unit_temp}
        shoes={shoes}
        fallbackPace={profile.typical_pace_sec_per_km}
      />
    </div>
  );
}
