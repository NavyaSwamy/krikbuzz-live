import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Lock, Target } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { RUN_BUCKETS, bucketLabel, type Prediction } from "../lib/types";
import { EmptyState } from "./ui";

interface Props {
  matchId: string;
  currentInnings: number;
  matchStatus: string;
  oversLimit: number;
  latestSequence: number;
  myPredictions: Prediction[];
  onPredicted: () => void;
}

export function PredictionPanel({ matchId, currentInnings, matchStatus, oversLimit, latestSequence, myPredictions, onPredicted }: Props) {
  const { user } = useAuth();
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const live = matchStatus === "LIVE" || matchStatus === "INNINGS_BREAK";
  // Approximate open over: balls bowled so far / 6, capped by overs limit.
  const oversBowled = Math.floor(latestSequence / 6);
  const openOver = Math.min(oversBowled, oversLimit - 1);
  const innings = currentInnings || 1;
  const existing = myPredictions.find((p) => p.matchId === matchId && p.innings === innings && p.overNumber === openOver);
  const locked = !!existing || !live;

  async function submit() {
    if (selected == null || busy || locked) return;
    if (!user) {
      setNotice({ kind: "err", text: "Sign in to make predictions." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await api.post(`/matches/${matchId}/predictions`, { innings, overNumber: openOver, bucket: selected });
      setConfirmed(true);
      setNotice({ kind: "ok", text: "Prediction locked in! Good luck." });
      onPredicted();
      setTimeout(() => setConfirmed(false), 2500);
    } catch (error) {
      setNotice({
        kind: "err",
        text: error instanceof ApiError ? error.message : "Failed to submit prediction",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm tracking-wide text-paper">
          <Target size={15} className="text-gold" /> Predict the next over
        </h3>
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-muted">
          {locked ? <Lock size={11} className="text-gold" /> : null}
          {locked ? "Locked" : `Innings ${innings} · Over ${openOver + 1}`}
        </span>
      </div>

      {!live && <EmptyState title="Predictions open at match start" hint="Wait for the match to go live." />}

      {live && (
        <>
          <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Run range prediction">
            {RUN_BUCKETS.map((b) => {
              const active = selected === b.index;
              const isMine = existing?.predictedBucket === b.index || existing?.predictedRuns === b.index;
              return (
                <motion.button
                  key={b.index}
                  role="radio"
                  aria-checked={active || isMine}
                  whileHover={locked ? undefined : { y: -4, scale: 1.03 }}
                  whileTap={locked ? undefined : { scale: 0.96 }}
                  onClick={() => !locked && setSelected(b.index)}
                  disabled={locked}
                  className={`relative rounded-2xl border p-4 text-center transition ${
                    isMine
                      ? "border-gold bg-gold/15"
                      : active
                        ? "border-goldbright bg-gold/10 shadow-[0_0_24px_rgba(212,175,55,0.25)]"
                        : "border-white/10 bg-ink/60 hover:border-gold/40"
                  } ${locked && !isMine ? "opacity-50" : ""}`}
                >
                  <p className="font-display text-lg text-paper">{b.label}</p>
                  <p className="mt-1 text-[10px] text-muted">{b.hint}</p>
                  {isMine && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-ink">
                      <CheckCircle2 size={12} />
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {notice && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`mt-3 text-xs ${notice.kind === "ok" ? "text-emerald-400" : "text-red-400"}`}
              >
                {notice.text}
              </motion.p>
            )}
          </AnimatePresence>

          <button
            onClick={submit}
            disabled={locked || selected == null || busy}
            className="mt-4 w-full rounded-xl bg-gold-gradient py-2.5 font-bold text-ink transition hover:brightness-110 disabled:opacity-40"
          >
            {confirmed ? "Prediction confirmed ✓" : locked ? "Predictions locked for this over" : "Submit prediction"}
          </button>
          <p className="mt-2 text-center text-[10px] text-muted">
            10 pts exact bucket · 3 pts adjacent · one prediction per over
          </p>
        </>
      )}

      {existing && (
        <p className="mt-3 rounded-lg bg-ink/60 px-3 py-2 text-xs text-muted">
          Your pick: <b className="text-goldbright">{bucketLabel(existing.predictedBucket ?? existing.predictedRuns)}</b>
          {existing.settled && existing.actualRuns != null && (
            <>
              {" "}· Actual {existing.actualRuns} runs · <b className="text-goldbright">+{existing.points ?? 0} pts</b>
            </>
          )}
        </p>
      )}
    </div>
  );
}
