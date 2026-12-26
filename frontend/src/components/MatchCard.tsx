import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, ChevronRight } from "lucide-react";
import type { MatchSnapshot } from "../lib/types";
import { LiveBadge } from "./ui";
import { teamColor, teamJersey, teamGlow } from "../lib/teams";

interface Props {
  match: MatchSnapshot["match"] & { snapshot?: MatchSnapshot["summary"] };
  index?: number;
}

export function MatchCard({ match, index = 0 }: Props) {
  const summary = (match as { snapshot?: MatchSnapshot["summary"] }).snapshot;
  const live = match.status === "LIVE" || match.status === "INNINGS_BREAK";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.35 }}
    >
      <Link
        to={`/matches/${match.slug}`}
        className="card group relative block overflow-hidden p-5 transition hover:border-gold/50 hover:shadow-gold-lg"
      >
        {live && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent, ${teamColor(match.teamACode)}, transparent)` }}
          />
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <LiveBadge status={match.status} />
              <span className="text-xs text-muted">{match.format}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-[10px] text-white"
                style={{ background: teamJersey(match.teamACode), boxShadow: `0 0 14px ${teamGlow(match.teamACode)}` }}
              >
                {match.teamACode}
              </span>
              <h3 className="truncate font-display text-base text-paper transition group-hover:text-goldbright">
                {match.teamAName} <span className="text-muted">vs</span> {match.teamBName}
              </h3>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-[10px] text-white"
                style={{ background: teamJersey(match.teamBCode), boxShadow: `0 0 14px ${teamGlow(match.teamBCode)}` }}
              >
                {match.teamBCode}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin size={11} /> {match.venue}, {match.city}
            </p>
          </div>
          <ChevronRight className="mt-1 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-gold" size={18} />
        </div>

        {summary && (summary.firstRuns != null || summary.secondRuns != null) ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border p-3" style={{ borderColor: `${teamColor(match.teamACode)}33`, background: `${teamColor(match.teamACode)}0d` }}>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: teamColor(match.teamACode) }}>{match.teamAName.split(" ").pop()}</p>
              <p className="mt-1 font-display text-xl text-paper">
                {summary.firstRuns ?? "–"}
                <span className="ml-1 text-xs font-normal text-muted">/{summary.firstWickets ?? "–"}</span>
              </p>
              <p className="text-[10px] text-muted">{summary.firstOvers ?? ""} ov</p>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: `${teamColor(match.teamBCode)}33`, background: `${teamColor(match.teamBCode)}0d` }}>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: teamColor(match.teamBCode) }}>{match.teamBName.split(" ").pop()}</p>
              <p className="mt-1 font-display text-xl text-paper">
                {summary.secondRuns ?? "–"}
                <span className="ml-1 text-xs font-normal text-muted">/{summary.secondWickets ?? "–"}</span>
              </p>
              <p className="text-[10px] text-muted">{summary.secondOvers ?? ""} ov</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-xs text-muted">
            {match.tossText ? `Toss: ${match.tossText}` : "Awaiting toss"} · {match.oversLimit} overs
          </p>
        )}

        {match.resultText && <p className="mt-3 text-sm font-semibold text-goldbright">{match.resultText}</p>}
      </Link>
    </motion.div>
  );
}
