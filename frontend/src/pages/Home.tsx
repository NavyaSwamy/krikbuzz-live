import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Bot, Radio, Sparkles, Target, Trophy, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { LeaderboardRow, MatchMeta, MatchSnapshot } from "../lib/types";
import { MatchCard } from "../components/MatchCard";
import { LeaderboardTable } from "../components/LeaderboardTable";
import { SectionTitle, Spinner, ErrorBox } from "../components/ui";
import { CricketSections } from "../components/cricket";

interface MatchWithSummary extends MatchMeta {
  summary?: MatchSnapshot["summary"];
}

export default function Home() {
  const [matches, setMatches] = useState<MatchWithSummary[] | null>(null);
  const [board, setBoard] = useState<LeaderboardRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.get<MatchWithSummary[]>("/matches"), api.get<LeaderboardRow[]>("/leaderboard")])
      .then(([m, b]) => {
        setMatches(m);
        setBoard(b);
      })
      .catch((e) => setError(e.message));
  }, []);

  const live = matches?.filter((m) => m.status === "LIVE" || m.status === "INNINGS_BREAK") ?? [];
  const upcoming = matches?.filter((m) => m.status === "SCHEDULED") ?? [];
  const completed = matches?.filter((m) => m.status === "COMPLETED") ?? [];
  const firstLive = live[0];

  return (
    <div className="stadium-bg min-h-screen">
      {/* Cinematic hero */}
      <section className="cinematic-bg relative flex min-h-[92vh] items-center overflow-hidden border-b border-white/10">
        {/* Floating gold particles */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className="gold-particle"
              style={{
                left: `${(i * 71) % 100}%`,
                bottom: "-10px",
                width: `${2 + (i % 3)}px`,
                height: `${2 + (i % 3)}px`,
                animationDuration: `${9 + (i % 7) * 2}s`,
                animationDelay: `${(i % 6) * 1.4}s`,
              }}
            />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-20 pt-24 text-center sm:pt-28">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <p className="mb-4 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.4em] text-goldbright">
              <Sparkles size={13} /> AI-powered cricket experience
            </p>
            <h1 className="font-display text-[13vw] leading-[0.9] sm:text-8xl lg:text-9xl">
              THE GAME
              <br />
              <span className="text-gold-metal">NEVER STOPS.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-balance text-base text-paper/80 sm:text-lg">
              Every ball. Every moment. Every fan. Live.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              {firstLive ? (
                <Link
                  to={`/matches/${firstLive.slug}`}
                  className="group flex items-center gap-2 rounded-full bg-gold-gradient px-7 py-3.5 font-display text-lg tracking-wide text-ink transition hover:brightness-110 hover:shadow-[0_0_40px_rgba(212,175,55,0.4)]"
                >
                  <span className="live-dot h-2.5 w-2.5 rounded-full bg-ink" /> EXPLORE LIVE MATCH
                </Link>
              ) : (
                <Link
                  to="/matches"
                  className="flex items-center gap-2 rounded-full bg-gold-gradient px-7 py-3.5 font-display text-lg tracking-wide text-ink transition hover:brightness-110 hover:shadow-[0_0_40px_rgba(212,175,55,0.4)]"
                >
                  <Radio size={18} /> EXPLORE LIVE MATCH
                </Link>
              )}
              <Link
                to="/signup"
                className="flex items-center gap-2 rounded-full border border-gold/50 bg-ink/40 px-7 py-3.5 font-display text-lg tracking-wide text-goldbright backdrop-blur-sm transition hover:bg-gold/10 hover:border-goldbright"
              >
                JOIN THE GAME
              </Link>
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
              className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] text-muted"
            >
              KRIK<span className="text-gold">BUZZ</span> LIVE
            </motion.p>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12">
        {error && <ErrorBox message={error} onRetry={() => location.reload()} />}
        {!matches && !error && <Spinner label="Loading matches…" />}

        {/* Live match section */}
        {live.length > 0 && (
          <section className="mb-12">
            <SectionTitle
              right={
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-red-400">
                  <span className="live-dot h-2 w-2 rounded-full bg-red-500" /> {live.length} live
                </span>
              }
            >
              Live now
            </SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {live.map((m, i) => (
                <MatchCard key={m.id} match={m} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* Prediction + Ask entry points */}
        {firstLive && (
          <section className="mb-12 grid gap-4 sm:grid-cols-2">
            <Link
              to={`/matches/${firstLive.slug}?tab=predict`}
              className="card group flex items-center gap-4 p-5 transition hover:border-gold/50"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/15 text-gold">
                <Target size={22} />
              </span>
              <div>
                <p className="font-display text-sm text-paper">Predict the next over</p>
                <p className="text-xs text-muted">0–5 · 6–10 · 11+ runs — earn up to 10 pts</p>
              </div>
              <ArrowRight size={18} className="ml-auto text-muted transition group-hover:translate-x-1 group-hover:text-gold" />
            </Link>
            <Link
              to={`/matches/${firstLive.slug}?tab=ask`}
              className="card group flex items-center gap-4 p-5 transition hover:border-gold/50"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/15 text-gold">
                <Bot size={22} />
              </span>
              <div>
                <p className="font-display text-sm text-paper">Ask the Match</p>
                <p className="text-xs text-muted">AI answers from live match data only</p>
              </div>
              <ArrowRight size={18} className="ml-auto text-muted transition group-hover:translate-x-1 group-hover:text-gold" />
            </Link>
          </section>
        )}

        <div className="grid gap-10 lg:grid-cols-3">
          <div className="space-y-10 lg:col-span-2">
            {/* Upcoming */}
            <section>
              <SectionTitle
                right={
                  <Link to="/matches" className="flex items-center gap-1 text-xs font-bold text-goldbright hover:underline">
                    All matches <ArrowRight size={13} />
                  </Link>
                }
              >
                Upcoming matches
              </SectionTitle>
              {matches && upcoming.length === 0 && (
                <div className="card p-8 text-center text-muted">No upcoming matches scheduled.</div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {upcoming.map((m, i) => (
                  <MatchCard key={m.id} match={m} index={i} />
                ))}
              </div>
            </section>

            {/* Recent results */}
            <section>
              <SectionTitle>Recent results</SectionTitle>
              {matches && completed.length === 0 && (
                <div className="card p-8 text-center text-muted">No completed matches yet.</div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {completed.slice(0, 4).map((m, i) => (
                  <MatchCard key={m.id} match={m} index={i} />
                ))}
              </div>
            </section>

            {/* Player highlights */}
            {firstLive?.summary && (
              <section>
                <SectionTitle
                  right={
                    <Link to={`/matches/${firstLive.slug}`} className="flex items-center gap-1 text-xs font-bold text-goldbright hover:underline">
                      Match centre <ArrowRight size={13} />
                    </Link>
                  }
                >
                  <span className="flex items-center gap-2"><Users size={15} className="text-gold" /> Player highlights</span>
                </SectionTitle>
                <div className="card grid grid-cols-3 gap-3 p-5 text-center">
                  <div>
                    <p className="font-display text-2xl text-goldbright">{firstLive.summary.firstRuns ?? "—"}</p>
                    <p className="text-[10px] uppercase text-muted">1st innings runs</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl text-goldbright">{firstLive.summary.firstWickets ?? "—"}</p>
                    <p className="text-[10px] uppercase text-muted">Wickets</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl text-goldbright">{firstLive.summary.ballsBowled ?? "—"}</p>
                    <p className="text-[10px] uppercase text-muted">Balls bowled</p>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Leaderboard preview */}
          <section>
            <SectionTitle
              right={
                <Link to="/leaderboard" className="flex items-center gap-1 text-xs font-bold text-goldbright hover:underline">
                  Full board <ArrowRight size={13} />
                </Link>
              }
            >
              Top predictors
            </SectionTitle>
            <LeaderboardTable rows={board.slice(0, 5)} />
          </section>
        </div>
      </div>

      {/* New cricket-experience sections — appended after all existing content */}
      <CricketSections />
    </div>
  );
}
