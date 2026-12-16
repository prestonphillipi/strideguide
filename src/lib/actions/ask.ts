"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfile, requireUser } from "@/lib/supabase/server";
import { getShoes, getUpcomingRuns, todayISO } from "@/lib/data";
import { payloadToText, respond, type AssistantPayload } from "@/lib/engine/ask/respond";
import type { Extracted } from "@/lib/engine/ask/extract";
import type { IntentId } from "@/lib/engine/ask/intents";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  payload: AssistantPayload | null;
  created_at: string;
}

export interface AskInput {
  conversationId?: string | null;
  text: string;
  intent?: IntentId;
  carry?: Extracted;
}

export type AskResult = { error: string } | { conversationId: string; messages: ChatMessage[] };

export async function askQuestion(input: AskInput): Promise<AskResult> {
  const text = input.text.trim().slice(0, 500);
  if (!text) return { error: "Type a question first." };
  const { supabase } = await requireUser();

  let conversationId = input.conversationId ?? null;
  if (!conversationId) {
    const title = text.length > 60 ? `${text.slice(0, 57)}…` : text;
    const { data, error } = await supabase.from("conversations").insert({ title }).select("id").single();
    if (error) return { error: error.message };
    conversationId = data.id as string;
  }

  const [profile, shoes, upcomingRuns, today] = await Promise.all([getProfile(), getShoes(), getUpcomingRuns(), todayISO()]);
  const payload = respond(text, { profile, shoes, upcomingRuns, today }, { intent: input.intent, carry: input.carry });

  const { data: inserted, error } = await supabase
    .from("messages")
    .insert([
      { conversation_id: conversationId, role: "user", content: text, payload: null },
      { conversation_id: conversationId, role: "assistant", content: payloadToText(payload), payload },
    ])
    .select("id, role, content, payload, created_at");
  if (error) return { error: error.message };
  await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
  revalidatePath("/ask", "layout");
  const sorted = (inserted as ChatMessage[]).sort((a, b) => (a.role === b.role ? 0 : a.role === "user" ? -1 : 1));
  return { conversationId, messages: sorted };
}

export async function deleteConversation(id: string, redirectTo?: string) {
  const { supabase } = await requireUser();
  await supabase.from("conversations").delete().eq("id", id);
  revalidatePath("/ask", "layout");
  if (redirectTo) redirect(redirectTo);
}

export async function deleteAllConversations() {
  const { supabase, user } = await requireUser();
  await supabase.from("conversations").delete().eq("user_id", user.id);
  revalidatePath("/ask", "layout");
  redirect("/ask");
}
