import type { Metadata } from "next";
import Link from "next/link";
import { Droplets, User } from "lucide-react";
import { ProfileForm } from "@/components/ProfileForm";
import { PageHeader } from "@/components/ui";
import { getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const profile = await getProfile();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Your profile" subtitle="Edit anytime. Everything here is private to your account." icon={<User className="h-5 w-5" />} />
      <div className="card mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-info/10 text-info"><Droplets className="h-5 w-5" /></div>
          <div>
            <p className="font-semibold">Sweat rate</p>
            <p className="text-sm text-muted">
              {profile.sweat_rate_l_per_hr ? `${profile.sweat_rate_l_per_hr.toFixed(2)} L/hr saved` : "Not measured yet"}
            </p>
          </div>
        </div>
        <Link href="/tools/sweat-rate" className="btn-secondary">{profile.sweat_rate_l_per_hr ? "Re-test" : "Calculate"}</Link>
      </div>
      <ProfileForm profile={profile} />
    </div>
  );
}
