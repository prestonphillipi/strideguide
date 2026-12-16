import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { ProfileForm } from "@/components/ProfileForm";
import { PageHeader } from "@/components/ui";
import { getProfile } from "@/lib/supabase/server";
import { skipOnboarding } from "@/lib/actions/profile";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const profile = await getProfile();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={`Welcome${profile.display_name ? `, ${profile.display_name}` : ""}!`}
        subtitle="Tell StrideGuide a bit about you. Every field is optional except your name, and you can change it all later."
        icon={<Sparkles className="h-5 w-5" />}
        actions={
          <form action={skipOnboarding}>
            <button className="btn-ghost">Skip for now</button>
          </form>
        }
      />
      <ProfileForm profile={profile} from="onboarding" />
    </div>
  );
}
