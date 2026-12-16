import type { Metadata } from "next";
import { Chat } from "@/components/Chat";
import { getProfile } from "@/lib/supabase/server";
import { loadAskPage } from "./load";

export const metadata: Metadata = { title: "Ask StrideGuide" };

export default async function AskPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [profile, data, sp] = await Promise.all([getProfile(), loadAskPage(null), searchParams]);
  return (
    <Chat
      key="new"
      conversationId={null}
      initialMessages={[]}
      conversations={data.conversations}
      suggestions={data.suggestions}
      ud={profile.unit_distance}
      ut={profile.unit_temp}
      firstName={profile.display_name?.split(" ")[0] ?? "there"}
      initialQuestion={sp.q}
    />
  );
}
