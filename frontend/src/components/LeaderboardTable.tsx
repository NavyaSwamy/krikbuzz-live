import { motion } from "framer-motion";
import { Trophy, TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { LeaderboardRow } from "../lib/types";
import { EmptyState } from "./ui";

function Avatar({ name, url }: { name: string; url?: string | null }) {
  if (url) return <img src={url} alt={name} className="h-9 w-9 rounded-full object-cover ring-2 ring-gold/40" />;
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-gradient text-sm font-bold text-ink ring-2 ring-gold/40">
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

function Movement({ value }: { value: number }) {
  if (value > 0) return <span className="flex items-center gap-0.5 text-emerald-400"><TrendingUp size={12} />{value}</span>;
  if (value < 0) return <span className="flex items-center gap-0.5 text-red-400"><TrendingDown size={12} />{Math.abs(value)}</span>;
  return <span className="flex items-center gap-0.5 text-muted"><Minus size={12} /></span>;
}

const PODIUM = [
  { rank: 2, height: "h-16", ring: "ring-slate-300/50" },
  { rank: 1, height: "h-24", ring: "ring-gold" },
  { rank: 3, height: "h-12", ring: "ring-amber-700/60" },
];

export function LeaderboardTable({ rows, highlightUserId }: { rows: LeaderboardRow[]; highlightUserId?: string }) {
  if (rows.length === 0) {
    return <EmptyState title="No predictions settled yet" hint="Points appear once overs are completed." />;
  }
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div>
      {/* Top-three podium */}
      <div className="mb-6 grid grid-cols-3 items-end gap-2">
        {PODIUM.map(({ rank, height, ring }) => {
          const row = top3.find((r) => r.rank === rank);
          if (!row) return <div key={rank} />;
          return (
            <motion.div
              key={rank}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: rank === 1 ? 0.1 : 0.2 }}
              className="flex flex-col items-center"
            >
              <Avatar name={row.displayName} url={row.avatarUrl} />
              <p className="mt-2 max-w-full truncate text-xs font-semibold text-paper">{row.displayName}</p>
              <p className="text-[10px] text-goldbright">{row.points} pts</p>
              <div className={`mt-2 w-full rounded-t-xl ${height} ${ring} flex items-start justify-center border border-b-0 bg-gradient-to-t from-charcoal to-ink pt-2`}>
                <span className="font-display text-xl text-gold">{rank}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="space-y-1.5">
        {rest.map((row, i) => (
          <motion.div
            key={row.userId}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
              row.userId === highlightUserId ? "border border-gold/40 bg-gold/10" : "bg-ink/50"
            }`}
          >
            <span className="w-6 text-center font-display text-sm text-muted">{row.rank}</span>
            <Avatar name={row.displayName} url={row.avatarUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-paper">{row.displayName}</p>
              <p className="text-[10px] text-muted">@{row.username} · {row.correct} correct</p>
            </div>
            <Movement value={row.movement} />
            <span className="font-display text-sm text-goldbright">{row.points}</span>
          </motion.div>
        ))}
      </div>

      {rows.length > 3 && (
        <p className="mt-3 flex items-center justify-center gap-1 text-[10px] text-muted">
          <Trophy size={10} className="text-gold" /> Top three on the podium · 10 pts exact · 3 pts adjacent
        </p>
      )}
    </div>
  );
}
