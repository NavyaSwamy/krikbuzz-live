import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import type { LeaderboardRow, MatchSnapshot } from "../lib/types";
import { LeaderboardTable } from "../components/LeaderboardTable";
import { SectionTitle, Spinner, ErrorBox } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function Leaderboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const matchId = params.get("matchId") ?? "";
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [matches, setMatches] = useState<MatchSnapshot["match"][]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<MatchSnapshot["match"][]>("/matches").then(setMatches).catch(() => undefined);
  }, []);

  useEffect(() => {
    setRows(null);
    api
      .get<LeaderboardRow[]>(`/leaderboard${matchId ? `?matchId=${matchId}` : ""}`)
      .then(setRows)
      .catch((e) => setError(e.message));
  }, [matchId]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <SectionTitle>Prediction leaderboard</SectionTitle>
      <div className="mb-6">
        <select
          value={matchId}
          onChange={(e) => setParams(e.target.value ? { matchId: e.target.value } : {})}
          className="rounded-xl border border-white/10 bg-charcoal px-4 py-2 text-sm text-paper focus:border-gold/50 focus:outline-none"
        >
          <option value="">All matches (global)</option>
          {matches.map((m) => (
            <option key={m.id} value={m.id}>
              {m.teamAName} vs {m.teamBName}
            </option>
          ))}
        </select>
      </div>
      {error && <ErrorBox message={error} onRetry={() => location.reload()} />}
      {!rows && !error && <Spinner />}
      {rows && <LeaderboardTable rows={rows} highlightUserId={user?.id} />}
      <p className="mt-4 text-center text-xs text-muted">
        Points: exact bucket = 10 · adjacent bucket = 3 · otherwise 0 · one prediction per over
      </p>
    </div>
  );
}
