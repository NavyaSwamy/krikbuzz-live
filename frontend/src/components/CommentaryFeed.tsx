import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { BallEvent } from "../lib/types";

interface Props {
  balls: BallEvent[];
  aiLines: { id: string; text: string; source: string }[];
}

function ballLabel(ball: BallEvent): string {
  if (ball.wicket) return "W";
  if (ball.extraType === "WIDE") return "wd";
  if (ball.extraType === "NO_BALL") return "nb";
  if (ball.extraType === "BYE" || ball.extraType === "LEG_BYE") return `${ball.extras}b`;
  return String(ball.totalRuns);
}

export function CommentaryFeed({ balls, aiLines }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [balls.length, aiLines.length]);

  // Merge engine commentary + AI lines chronologically (AI lines appended at end).
  const items = [
    ...balls.slice(-60).map((b) => ({
      key: `b${b.sequence ?? b.overNumber * 10 + b.ballInOver}`,
      over: `${b.overNumber + 1}.${b.ballInOver}`,
      text: b.commentary,
      label: ballLabel(b),
      wicket: b.wicket,
      boundary: b.totalRuns === 4 || b.totalRuns === 6,
      ai: false,
    })),
    ...aiLines.slice(-10).map((a) => ({
      key: a.id,
      over: "AI",
      text: a.text,
      label: "✦",
      wicket: false,
      boundary: false,
      ai: true,
    })),
  ];

  return (
    <div className="card flex h-[480px] flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h3 className="font-display text-sm tracking-wide text-paper">Ball-by-ball</h3>
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gold">
          <Sparkles size={11} /> AI enhanced
        </span>
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto px-4 py-3">
        {items.length === 0 && <p className="py-8 text-center text-sm text-muted">Waiting for the first ball…</p>}
        <div className="space-y-2">
          {items.map((item) => (
            <motion.div
              key={item.key}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex gap-3 rounded-lg px-2 py-1.5 ${item.ai ? "bg-gold/5" : ""}`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                  item.wicket
                    ? "bg-red-500/80 text-white"
                    : item.boundary
                      ? "bg-gold-gradient text-ink"
                      : item.ai
                        ? "bg-gold/20 text-goldbright"
                        : "bg-white/10 text-muted"
                }`}
              >
                {item.label}
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  {item.over} {item.ai && <span className="text-gold">· Gemini</span>}
                </p>
                <p className={`text-sm ${item.ai ? "text-goldbright" : "text-paper/90"}`}>{item.text}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <div ref={endRef} />
      </div>
    </div>
  );
}
