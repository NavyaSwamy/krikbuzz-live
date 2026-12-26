import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, ShieldCheck, AlertTriangle, Loader2 } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { ChatMessage } from "../lib/types";
import { EmptyState, Spinner } from "./ui";

interface Props {
  matchId: string;
  liveMessages: ChatMessage[];
  matchLive: boolean;
}

function Avatar({ name, url }: { name: string; url?: string | null }) {
  if (url) {
    return <img src={url} alt={name} className="h-8 w-8 rounded-full object-cover ring-1 ring-white/15" />;
  }
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-gradient text-xs font-bold text-ink ring-1 ring-white/15">
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

function timeLabel(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatPanel({ matchId, liveMessages, matchLive }: Props) {
  const { user } = useAuth();
  const [history, setHistory] = useState<ChatMessage[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [pending, setPending] = useState<ChatMessage[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    setHistory(null);
    setLoadError(null);
    api
      .get<ChatMessage[]>(`/matches/${matchId}/chat?limit=50`)
      .then((msgs) => setHistory(msgs.reverse()))
      .catch((e) => setLoadError(e instanceof ApiError ? e.message : "Failed to load chat"));
  }, [matchId]);

  const messages = [...(history ?? []), ...pending, ...liveMessages].slice(-80);

  useEffect(() => {
    if (stickToBottom.current) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function onScroll() {
    const el = listRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  }

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    if (!user) {
      setNotice({ kind: "error", text: "Sign in to join the chat." });
      return;
    }
    setSending(true);
    setNotice(null);
    const optimistic: ChatMessage = {
      id: `pending-${Date.now()}`,
      matchId,
      body,
      createdAt: new Date().toISOString(),
      status: "SENDING",
      user: { username: user.username, displayName: user.displayName, avatarUrl: user.avatarUrl ?? null },
    };
    setPending((prev) => [...prev, optimistic]);
    setText("");
    try {
      const msg = await api.post<ChatMessage>("/chat", { matchId, body });
      setPending((prev) => prev.filter((m) => m.id !== optimistic.id));
      setHistory((prev) => [...(prev ?? []), { ...msg, status: "APPROVED" }]);
    } catch (error) {
      setPending((prev) => prev.filter((m) => m.id !== optimistic.id));
      if (error instanceof ApiError && error.status === 422) {
        setNotice({ kind: "error", text: "Message blocked by moderation. Keep it friendly!" });
      } else if (error instanceof ApiError && error.status === 429) {
        setNotice({ kind: "error", text: error.message });
      } else {
        setNotice({ kind: "error", text: error instanceof ApiError ? error.message : "Failed to send" });
      }
      setText(body);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card flex h-[480px] flex-col sm:h-[560px]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h3 className="font-display text-sm tracking-wide text-paper">Fan Chat</h3>
        <span className="flex items-center gap-1 text-[10px] text-muted">
          <ShieldCheck size={11} className="text-gold" /> AI moderated · 5 msgs / 10s
        </span>
      </div>

      <div ref={listRef} onScroll={onScroll} className="scrollbar-thin flex-1 overflow-y-auto px-3 py-3 sm:px-4">
        {history === null && !loadError && (
          <div className="flex h-full items-center justify-center">
            <Spinner />
          </div>
        )}
        {loadError && (
          <EmptyState title="Couldn't load chat" hint={loadError} />
        )}
        {history !== null && !loadError && !matchLive && messages.length === 0 && (
          <EmptyState title="Chat opens at match start" hint="Fans can chat once the match goes live." />
        )}
        {history !== null && !loadError && matchLive && messages.length === 0 && (
          <EmptyState title="No messages yet" hint="Be the first to cheer!" />
        )}

        <div className="space-y-2.5">
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="flex gap-2.5"
              >
                <Avatar name={m.user.displayName} url={m.user.avatarUrl} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-xs font-semibold text-goldbright">{m.user.displayName}</span>
                    <span className="text-[10px] text-muted">@{m.user.username}</span>
                    <span className="ml-auto shrink-0 text-[10px] text-muted/70">{timeLabel(m.createdAt)}</span>
                  </div>
                  <p className="break-words text-sm text-paper/90">{m.body}</p>
                  {m.status === "SENDING" && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-muted">
                      <Loader2 size={10} className="animate-spin" /> sending…
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div ref={endRef} />
      </div>

      <div className="border-t border-white/10 p-3">
        <AnimatePresence>
          {notice && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`mb-2 flex items-center gap-1.5 text-xs ${notice.kind === "error" ? "text-red-400" : "text-goldbright"}`}
            >
              <AlertTriangle size={12} /> {notice.text}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            maxLength={280}
            placeholder={user ? "Cheer your team…" : "Sign in to chat"}
            disabled={!user || !matchLive || sending}
            className="flex-1 rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper placeholder:text-muted/60 focus:border-gold/50 focus:outline-none disabled:opacity-50"
          />
          <button
            onClick={send}
            disabled={sending || !text.trim() || !user || !matchLive}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-gradient text-ink transition hover:brightness-110 disabled:opacity-40"
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
        <p className="mt-1.5 text-right text-[10px] text-muted/60">{text.length}/280</p>
      </div>
    </div>
  );
}
