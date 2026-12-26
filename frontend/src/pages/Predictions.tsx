import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Prediction } from "../lib/types";
import { SectionTitle, Spinner, ErrorBox, EmptyState } from "../components/ui";

export default function Predictions() {
  const { user } = useAuth();
  const [preds, setPreds] = useState<Prediction[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .get<Prediction[]>("/predictions/me")
      .then(setPreds)
      .catch((e) => setError(e.message));
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl text-paper">Your predictions</h1>
        <p className="mt-2 text-muted">Sign in to see your prediction history and points.</p>
        <Link to="/login" className="mt-4 inline-block rounded-full bg-gold-gradient px-6 py-2.5 font-bold text-ink">
          Sign in
        </Link>
      </div>
    );
  }

  const settled = preds?.filter((p) => p.settled) ?? [];
  const totalPoints = settled.reduce((s, p) => s + (p.points ?? 0), 0);
  const exact = settled.filter((p) => p.points === 25).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <SectionTitle
        right={
          <div className="text-right">
            <p className="font-display text-xl text-goldbright">{totalPoints} pts</p>
            <p className="text-[10px] uppercase tracking-wider text-muted">{exact} exact</p>
          </div>
        }
      >
        My predictions
      </SectionTitle>
      {error && <ErrorBox message={error} onRetry={() => location.reload()} />}
      {!preds && !error && <Spinner />}
      {preds && preds.length === 0 && <EmptyState title="No predictions yet" hint="Open a live match and predict the next over." />}
      {preds && preds.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[10px] font-bold uppercase tracking-widest text-muted">
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3">Over</th>
                <th className="px-4 py-3 text-right">Predicted</th>
                <th className="px-4 py-3 text-right">Actual</th>
                <th className="px-4 py-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {preds.map((p) => (
                <tr key={p.id} className="border-b border-white/5">
                  <td className="px-4 py-2.5">
                    {p.match ? (
                      <Link to={`/matches/${p.match.slug}`} className="text-paper hover:text-goldbright">
                        {p.match.teamAName} vs {p.match.teamBName}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    Inn {p.innings} · Over {p.overNumber + 1}
                  </td>
                  <td className="px-4 py-2.5 text-right text-paper">{p.predictedRuns}</td>
                  <td className="px-4 py-2.5 text-right text-muted">{p.settled ? p.actualRuns : "—"}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-goldbright">{p.settled ? `+${p.points ?? 0}` : "pending"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
