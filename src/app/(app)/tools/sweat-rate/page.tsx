import type { Metadata } from "next";
import { Droplets } from "lucide-react";
import { SweatRateCalc } from "@/components/SweatRateCalc";
import { PageHeader } from "@/components/ui";
import { getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sweat rate calculator" };

export default async function SweatRatePage() {
  const profile = await getProfile();
  return (
    <div>
      <PageHeader title="Sweat rate calculator" subtitle="Measure how much fluid you lose per hour to personalize hydration." icon={<Droplets className="h-5 w-5" />} />
      <SweatRateCalc uw={profile.unit_weight} current={profile.sweat_rate_l_per_hr} />
    </div>
  );
}
