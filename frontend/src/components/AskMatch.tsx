import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Send, Sparkles } from "lucide-react";
import { api } from "../lib/api";

interface Props {
  matchId: string;
}

interface Qa {
  q: string;
  a: string;
  source: string;
}

const SUGGESTIONS = [
  "What is the current score?",
  "Who is currently batting?",
  "Who is bowling?",
  "What is the run rate?",
  "How many wickets have fallen?",
  "What happened in the last over?",
  "Who scored the most runs?",
];

export function AskMatch({ matchId }: Props) {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<Qa[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history.length, busy]);

  async function ask(q?: string) {
    const text = (q ?? question).trim();
    if (!text || busy) return;
    setBusy(true);
    setQuestion("");
    try {
      const res = await api.post<{ answer: string; source: string }>(`/matches/${matchId}/ask`, { question: text });
      setHistory((prev) => [...prev.slice(-9), { q: text, a: res.answer, source: res.source }]);
    } catch {
      setHistory((prev) => [
        ...prev.slice(-9),
        { q: text, a: "Sorry, the assistant is unavailable right now. Please try again.", source: "fallback" },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card flex h-[480px] flex-col sm:h-[560px]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <Bot size={16} className="text-gold" />
        <h3 className="font-display text-sm tracking-wide text-paper">Ask the Match</h3>
        <span className="ml-auto flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted">
          <Sparkles size={10} className="text-gold" /> Gemini AI
        </span>
      </div>

      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {history.length === 0 && (
          <div className="py-4">
            <p className="mb-3 text-center text-sm text-muted">Ask anything about this match — answers come only from live match data.</p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="rounded-full border border-gold/30 bg-gold/5 px-3 py-1.5 text-xs text-goldbright transition hover:bg-gold/15"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {history.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-1"
            >
              <p className="ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm bg-gold/15 px-3 py-1.5 text-sm text-paper">{item.q}</p>
              <p className="w-fit max-w-[90%] rounded-xl rounded-bl-sm border border-white/10 bg-ink px-3 py-1.5 text-sm text-paper/90">
                {item.a}
                <span className="ml-2 text-[9px] uppercase text-muted">{item.source}</span>
              </p>
            </motion.div>
          ))}
        </AnimatePresence>

        {busy && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-xs text-muted">
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-1.5 w-1.5 rounded-full bg-gold"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </span>
            Thinking…
          </motion.div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-white/10 p-3">
        <div className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask()}
            maxLength={500}
            placeholder="Ask about the match…"
            className="flex-1 rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper placeholder:text-muted/60 focus:border-gold/50 focus:outline-none"
          />
          <button
            onClick={() => ask()}
            disabled={busy || !question.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-gradient text-ink transition hover:brightness-110 disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
