import "server-only";
import { requireUser } from "@/lib/supabase/server";
import { getShoes, getUpcomingRuns } from "@/lib/data";
import { suggestQuestions } from "@/lib/engine/ask/respond";
import type { ChatMessage } from "@/lib/actions/ask";
import type { ConversationSummary } from "@/components/Chat";

export async function loadAskPage(conversationId: string | null) {
  const { supabase } = await requireUser();
  const [{ data: convs }, shoes, upcomingRuns, msgs] = await Promise.all([
    supabase.from("conversations").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(50),
    getShoes(),
    getUpcomingRuns(),
    conversationId
      ? supabase
          .from("messages")
          .select("id, role, content, payload, created_at")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true })
          .order("role", { ascending: false })
      : Promise.resolve({ data: [] as ChatMessage[] }),
  ]);
  return {
    conversations: (convs ?? []) as ConversationSummary[],
    messages: (msgs.data ?? []) as ChatMessage[],
    suggestions: suggestQuestions({ shoes, upcomingRuns }),
  };
}
