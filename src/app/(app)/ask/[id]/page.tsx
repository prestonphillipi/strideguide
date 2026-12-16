import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Chat } from "@/components/Chat";
import { getProfile, requireUser } from "@/lib/supabase/server";
import { loadAskPage } from "../load";

export const metadata: Metadata = { title: "Ask StrideGuide" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: conv } = await supabase.from("conversations").select("id").eq("id", id).maybeSingle();
  if (!conv) notFound();
  const [profile, data] = await Promise.all([getProfile(), loadAskPage(id)]);
  return (
    <Chat
      key={id}
      conversationId={id}
      initialMessages={data.messages}
      conversations={data.conversations}
      suggestions={data.suggestions}
      ud={profile.unit_distance}
      ut={profile.unit_temp}
      firstName={profile.display_name?.split(" ")[0] ?? "there"}
    />
  );
}
