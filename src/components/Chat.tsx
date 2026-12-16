"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUp, Bot, Cpu, Loader2, MessageCircle, Plus, Trash2 } from "lucide-react";
import { askQuestion, deleteAllConversations, deleteConversation, type ChatMessage } from "@/lib/actions/ask";
import type { AnswerPayload, AssistantPayload, FollowupPayload } from "@/lib/engine/ask/respond";
import { CONDITIONS, RUN_TYPES, labelOf } from "@/lib/options";
import type { UnitDistance, UnitTemp } from "@/lib/types";
import { fromDisplayDistance, fromDisplayTemp } from "@/lib/units";
import { LogoMark } from "./Logo";
import { Sources } from "./results";
import { Select, WarningList, Why } from "./ui";

export interface ConversationSummary {
  id: string;
  title: string;
  updated_at: string;
}

function AnswerCard({ p }: { p: AnswerPayload }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="font-display text-lg font-bold leading-snug">{p.title}</p>
        <p className="mt-0.5 text-sm text-muted">{p.summary}</p>
      </div>
      {p.warnings.some((w) => w.level === "danger") && <WarningList warnings={p.warnings.filter((w) => w.level === "danger")} />}
      {p.sections.map((s) => (
        <div key={s.heading} className="rounded-xl bg-surface-2/70 p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-accent">{s.heading}</p>
          <ul className="space-y-2">
            {s.items.map((it, i) => (
              <li key={i} className="text-sm">
                <p className="font-semibold">{it.title}</p>
                {it.detail && <p className="text-muted">{it.detail}</p>}
                {it.why && <Why>{it.why}</Why>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <WarningList warnings={p.warnings.filter((w) => w.level !== "danger")} />
      {p.context.length > 0 && (
        <div className="text-xs text-muted">
          <p className="font-semibold">Based on:</p>
          <ul className="list-disc pl-4">{p.context.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      )}
      {p.sources && p.sources.length > 0 && <Sources sources={p.sources} disclaimer={p.disclaimer} />}
      {p.link && (
        <Link href={p.link.href} className="btn-secondary px-3 py-2 text-xs">
          {p.link.label} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function FollowupForm({
  p,
  ud,
  ut,
  disabled,
  onSubmit,
}: {
  p: FollowupPayload;
  ud: UnitDistance;
  ut: UnitTemp;
  disabled: boolean;
  onSubmit: (text: string, carry: FollowupPayload["carry"]) => void;
}) {
  const [temp, setTemp] = useState("");
  const [cond, setCond] = useState("");
  const [dist, setDist] = useState("");
  const [type, setType] = useState(p.carry.runType ?? "");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const carry = { ...p.carry };
    const parts: string[] = [];
    if (p.fields.includes("temp")) {
      const t = parseFloat(temp);
      if (Number.isNaN(t)) return;
      carry.tempC = fromDisplayTemp(t, ut);
      parts.push(`${t}°${ut}`);
    }
    if (p.fields.includes("conditions") && cond) {
      carry.conditions = cond as typeof carry.conditions;
      parts.push(labelOf(CONDITIONS, cond));
    }
    if (p.fields.includes("distance")) {
      const d = parseFloat(dist);
      if (!(d > 0)) return;
      carry.distanceKm = fromDisplayDistance(d, ud);
      parts.push(`${d} ${ud}`);
    }
    if (p.fields.includes("runType")) {
      if (!type && !p.fields.includes("distance")) return;
      if (type) {
        carry.runType = type as typeof carry.runType;
        parts.push(labelOf(RUN_TYPES, type).toLowerCase());
      }
    }
    onSubmit(parts.join(", "), carry);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="font-semibold">{p.prompt}</p>
      <div className="flex flex-wrap items-end gap-2">
        {p.fields.includes("temp") && (
          <input type="number" className="input w-32" placeholder={`°${ut}`} value={temp} onChange={(e) => setTemp(e.target.value)} required aria-label={`Temperature in °${ut}`} />
        )}
        {p.fields.includes("conditions") && (
          <div className="w-40"><Select options={CONDITIONS} value={cond} onChange={setCond} placeholder="Conditions (optional)" /></div>
        )}
        {p.fields.includes("distance") && (
          <input type="number" step="0.1" className="input w-32" placeholder={ud} value={dist} onChange={(e) => setDist(e.target.value)} required aria-label={`Distance in ${ud}`} />
        )}
        {p.fields.includes("runType") && (
          <div className="w-40"><Select options={RUN_TYPES} value={type} onChange={setType} placeholder={p.fields.includes("distance") ? "Run type (optional)" : "Run type"} /></div>
        )}
        <button className="btn-primary" disabled={disabled}>Continue</button>
      </div>
    </form>
  );
}

function AssistantBubble({ p, ...rest }: { p: AssistantPayload | null; content: string; ud: UnitDistance; ut: UnitTemp; isLast: boolean; busy: boolean; onFollowup: (text: string, intent: FollowupPayload["intent"], carry: FollowupPayload["carry"]) => void }) {
  return (
    <div className="flex gap-3 animate-rise">
      <LogoMark className="mt-1 h-8 w-8 shrink-0" />
      <div className="card min-w-0 max-w-2xl flex-1 rounded-tl-md p-4">
        {!p ? (
          <p className="text-sm">{rest.content}</p>
        ) : p.kind === "answer" ? (
          <AnswerCard p={p} />
        ) : p.kind === "followup" ? (
          rest.isLast ? (
            <FollowupForm p={p} ud={rest.ud} ut={rest.ut} disabled={rest.busy} onSubmit={(t, c) => rest.onFollowup(t, p.intent, c)} />
          ) : (
            <p className="text-sm">{p.prompt}</p>
          )
        ) : (
          <div className="space-y-3">
            <p className="text-sm">{p.text}</p>
            <div className="flex flex-wrap gap-2">
              {p.links.map((l) => (
                <Link key={l.href} href={l.href} className="btn-secondary px-3 py-1.5 text-xs">{l.label}</Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Chat({
  conversationId,
  initialMessages,
  conversations,
  suggestions,
  ud,
  ut,
  firstName,
  initialQuestion,
}: {
  conversationId: string | null;
  initialMessages: ChatMessage[];
  conversations: ConversationSummary[];
  suggestions: string[];
  ud: UnitDistance;
  ut: UnitTemp;
  firstName: string;
  initialQuestion?: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [convId, setConvId] = useState(conversationId);
  const [input, setInput] = useState("");
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();
  const [, startNav] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const askedInitial = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pendingText]);

  const send = (text: string, intent?: FollowupPayload["intent"], carry?: FollowupPayload["carry"]) => {
    const t = text.trim();
    if (!t || busy) return;
    setError(null);
    setPendingText(t);
    setInput("");
    startBusy(async () => {
      const res = await askQuestion({ conversationId: convId, text: t, intent, carry });
      setPendingText(null);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setMessages((m) => [...m, ...res.messages]);
      if (!convId) {
        setConvId(res.conversationId);
        router.replace(`/ask/${res.conversationId}`, { scroll: false });
      }
    });
  };

  useEffect(() => {
    if (initialQuestion && !askedInitial.current) {
      askedInitial.current = true;
      send(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  return (
    <div className="flex h-[calc(100dvh-11rem)] min-h-[520px] gap-5 md:h-[calc(100dvh-6rem)]">
      {/* Conversation list */}
      <aside className="hidden w-64 shrink-0 flex-col lg:flex">
        <Link href="/ask" className="btn-primary mb-3" onClick={() => { setMessages([]); setConvId(null); }}>
          <Plus className="h-4 w-4" /> New conversation
        </Link>
        <div className="card flex-1 overflow-y-auto p-2">
          <p className="px-2 pb-1 pt-1 text-[11px] font-bold uppercase tracking-widest text-muted">History</p>
          {conversations.length === 0 && <p className="px-2 py-2 text-sm text-muted">No saved conversations yet.</p>}
          {conversations.map((c) => (
            <div key={c.id} className={`group flex items-center rounded-lg ${c.id === convId ? "bg-accent-soft" : "hover:bg-surface-2"}`}>
              <Link href={`/ask/${c.id}`} className="min-w-0 flex-1 px-2.5 py-2">
                <p className={`truncate text-sm ${c.id === convId ? "font-semibold text-accent" : ""}`}>{c.title}</p>
                <p className="text-[11px] text-muted">{new Date(c.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
              </Link>
              <button
                className="mr-1 rounded-md p-1.5 text-muted opacity-0 transition hover:text-bad group-hover:opacity-100 focus:opacity-100"
                aria-label={`Delete conversation ${c.title}`}
                onClick={() => {
                  if (confirm("Delete this conversation?")) startNav(() => deleteConversation(c.id, c.id === convId ? "/ask" : undefined));
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        {conversations.length > 0 && (
          <button
            className="btn-ghost mt-2 text-xs text-bad"
            onClick={() => {
              if (confirm("Delete ALL conversation history? This can't be undone.")) startNav(() => deleteAllConversations());
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete all history
          </button>
        )}
      </aside>

      {/* Chat */}
      <section className="card flex min-w-0 flex-1 flex-col overflow-hidden p-0">
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent"><MessageCircle className="h-5 w-5" /></div>
            <div>
              <p className="font-display font-bold leading-tight">Ask StrideGuide</p>
              <p className="flex items-center gap-1 text-[11px] font-semibold text-muted"><Cpu className="h-3 w-3" /> Rule-based assistant · not AI</p>
            </div>
          </div>
          <div className="flex items-center gap-1 lg:hidden">
            <Link href="/ask" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => { setMessages([]); setConvId(null); }}><Plus className="h-4 w-4" /> New</Link>
            {conversations.length > 0 && (
              <details className="relative">
                <summary className="btn-ghost list-none px-2.5 py-1.5 text-xs [&::-webkit-details-marker]:hidden">History</summary>
                <div className="absolute right-0 z-20 mt-1 max-h-80 w-64 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-xl">
                  {conversations.map((c) => (
                    <Link key={c.id} href={`/ask/${c.id}`} className="block truncate rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">{c.title}</Link>
                  ))}
                  {convId && (
                    <button className="w-full rounded-lg px-2.5 py-2 text-left text-sm text-bad hover:bg-surface-2" onClick={() => { if (confirm("Delete this conversation?")) startNav(() => deleteConversation(convId, "/ask")); }}>
                      Delete this conversation
                    </button>
                  )}
                  <button className="w-full rounded-lg px-2.5 py-2 text-left text-sm text-bad hover:bg-surface-2" onClick={() => { if (confirm("Delete ALL conversation history?")) startNav(() => deleteAllConversations()); }}>
                    Delete all history
                  </button>
                </div>
              </details>
            )}
          </div>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5">
          {messages.length === 0 && !pendingText && (
            <div className="mx-auto max-w-xl py-6 text-center animate-rise">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent text-white"><Bot className="h-7 w-7" /></div>
              <h2 className="mt-4 text-2xl font-extrabold">Hi {firstName}! What are you running next?</h2>
              <p className="mt-1 text-sm text-muted">
                Ask about shoes, clothing, fueling, hydration or recovery. I use your profile, shoes and planned runs, and I&apos;ll ask if I need more details.
              </p>
            </div>
          )}
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end animate-rise">
                <p className="max-w-[80%] rounded-2xl rounded-tr-md bg-accent px-4 py-2.5 text-sm font-medium text-white">{m.content}</p>
              </div>
            ) : (
              <AssistantBubble
                key={m.id}
                p={m.payload}
                content={m.content}
                ud={ud}
                ut={ut}
                isLast={i === messages.length - 1}
                busy={busy}
                onFollowup={(t, intent, carry) => send(t, intent, carry)}
              />
            ),
          )}
          {pendingText && (
            <>
              <div className="flex justify-end">
                <p className="max-w-[80%] rounded-2xl rounded-tr-md bg-accent px-4 py-2.5 text-sm font-medium text-white">{pendingText}</p>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted">
                <LogoMark className="h-8 w-8" /> <Loader2 className="h-4 w-4 animate-spin" /> Checking your profile and runs…
              </div>
            </>
          )}
          {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p>}
          <div ref={endRef} />
        </div>

        <div className="border-t border-line p-3">
          <div className="mb-2.5 flex gap-2 overflow-x-auto pb-1">
            {suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} disabled={busy} className="chip shrink-0 whitespace-nowrap text-xs">
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              className="input flex-1 py-3"
              placeholder="e.g. What should I wear for 8 miles at 30°F and windy?"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              aria-label="Ask a question"
            />
            <button className="btn-primary h-11 w-11 shrink-0 p-0" disabled={busy || !input.trim()} aria-label="Send">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-5 w-5" />}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
