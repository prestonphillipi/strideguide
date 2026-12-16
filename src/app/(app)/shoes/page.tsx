import type { Metadata } from "next";
import { Footprints } from "lucide-react";
import { ShoeManager } from "@/components/ShoeManager";
import { PageHeader } from "@/components/ui";
import { getShoes } from "@/lib/data";
import { getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Shoes" };

export default async function ShoesPage() {
  const [profile, shoes] = await Promise.all([getProfile(), getShoes()]);
  return (
    <div>
      <PageHeader title="My shoes" subtitle="Your rotation, mileage and replacement reminders." icon={<Footprints className="h-5 w-5" />} />
      <ShoeManager shoes={shoes} unit={profile.unit_distance} />
    </div>
  );
}
