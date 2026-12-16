import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { RunForm } from "@/components/RunForm";
import { PageHeader } from "@/components/ui";
import { runToDraft } from "@/lib/draft";
import { getRun, getShoes } from "@/lib/data";
import { getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit run" };

export default async function EditRunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [profile, shoes, run] = await Promise.all([getProfile(), getShoes(), getRun(id)]);
  if (!run) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Edit run" icon={<Pencil className="h-5 w-5" />} />
      <RunForm initial={runToDraft(run, profile.unit_distance, profile.unit_temp)} runId={run.id} ud={profile.unit_distance} ut={profile.unit_temp} shoes={shoes} fallbackPace={profile.typical_pace_sec_per_km} />
    </div>
  );
}
