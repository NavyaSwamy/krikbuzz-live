import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { MatchSnapshot } from "../lib/types";
import { MatchCard } from "../components/MatchCard";
import { SectionTitle, Spinner, ErrorBox, EmptyState } from "../components/ui";

export default function Matches() {
  const [matches, setMatches] = useState<(MatchSnapshot["match"] & { snapshot?: MatchSnapshot["summary"] })[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "LIVE" | "UPCOMING" | "COMPLETED">("ALL");

  useEffect(() => {
    api
      .get<any[]>("/matches")
      .then(setMatches)
      .catch((e) => setError(e.message));
  }, []);

  const filtered = (matches ?? []).filter((m) => {
    if (filter === "ALL") return true;
    if (filter === "LIVE") return m.status === "LIVE" || m.status === "INNINGS_BREAK";
    if (filter === "UPCOMING") return m.status === "SCHEDULED";
    return m.status === "COMPLETED";
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <SectionTitle>Match centre</SectionTitle>
      <div className="mb-6 flex gap-2">
        {(["ALL", "LIVE", "UPCOMING", "COMPLETED"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
              filter === f ? "bg-gold-gradient text-ink" : "border border-white/10 text-muted hover:text-paper"
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      {error && <ErrorBox message={error} onRetry={() => location.reload()} />}
      {!matches && !error && <Spinner />}
      {matches && filtered.length === 0 && <EmptyState title="No matches in this view" />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((m, i) => (
          <MatchCard key={m.id} match={m} index={i} />
        ))}
      </div>
    </div>
  );
}
