import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Mail, Shield } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { LeaderboardRow, Prediction, TeamProfile } from "../lib/types";
import { bucketLabel } from "../lib/types";
import { SectionTitle, Spinner, ErrorBox } from "../components/ui";
import { LeaderboardTable } from "../components/LeaderboardTable";

export default function Profile() {
  const { user, refresh } = useAuth();
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [board, setBoard] = useState<LeaderboardRow[]>([]);
  const [teams, setTeams] = useState<TeamProfile[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [favoriteTeam, setFavoriteTeam] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    setFavoriteTeam(user.favoriteTeam ?? "");
    api.get<Prediction[]>("/predictions/me").then(setPreds).catch(() => undefined);
    api.get<LeaderboardRow[]>("/leaderboard").then(setBoard).catch(() => undefined);
    api.get<TeamProfile[]>("/matches/teams").then(setTeams).catch(() => undefined);
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl text-paper">Profile</h1>
        <p className="mt-2 text-muted">Sign in to view your profile.</p>
        <Link to="/login" className="mt-4 inline-block rounded-full bg-gold-gradient px-6 py-2.5 font-bold text-ink">
          Sign in
        </Link>
      </div>
    );
  }

  const settled = preds.filter((p) => p.settled);
  const points = settled.reduce((s, p) => s + (p.points ?? 0), 0);
  const correct = settled.filter((p) => (p.points ?? 0) === 10).length;
  const rank = board.findIndex((r) => r.userId === user.id);

  const achievements = [
    { label: "First prediction", icon: "🎯", unlocked: preds.length >= 1 },
    { label: "On the board", icon: "🏅", unlocked: points > 0 },
    { label: "Sharpshooter (5 exact)", icon: "🔥", unlocked: correct >= 5 },
    { label: "Century club (100 pts)", icon: "👑", unlocked: points >= 100 },
  ];

  async function save() {
    setError(null);
    setSaved(false);
    try {
      await api.patch("/auth/me", { displayName, favoriteTeam: favoriteTeam || null });
      await refresh();
      setSaved(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Save failed");
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="card mb-8 flex flex-wrap items-center gap-5 p-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-gradient font-display text-2xl text-ink">
          {user.displayName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl text-paper">{user.displayName}</h1>
          <p className="text-sm text-muted">@{user.username}</p>
          <p className="mt-1 flex items-center gap-3 text-xs text-muted">
            <span className="flex items-center gap-1"><Mail size={11} /> {user.email}</span>
            <span className="flex items-center gap-1"><CalendarDays size={11} /> Joined {new Date(user.createdAt).toLocaleDateString()}</span>
            {user.role === "ADMIN" && <span className="flex items-center gap-1 text-goldbright"><Shield size={11} /> Admin</span>}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl text-goldbright">{points}</p>
          <p className="text-[10px] uppercase tracking-wider text-muted">total points</p>
          {rank >= 0 && <p className="mt-1 text-xs text-muted">Rank #{rank + 1} globally</p>}
        </div>
      </div>

      <SectionTitle>Achievements</SectionTitle>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {achievements.map((a) => (
          <div
            key={a.label}
            className={`card p-4 text-center transition ${a.unlocked ? "border-gold/40" : "opacity-40 grayscale"}`}
            title={a.unlocked ? a.label : "Locked"}
          >
            <p className="text-2xl">{a.icon}</p>
            <p className="mt-1 text-xs font-semibold text-paper">{a.label}</p>
            <p className="text-[10px] text-muted">{a.unlocked ? "Unlocked" : "Locked"}</p>
          </div>
        ))}
      </div>

      <div className="card mb-8 p-5">
        <SectionTitle>Edit profile</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">Display name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} className="w-full rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper focus:border-gold/50 focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">Favorite team</label>
            <select value={favoriteTeam} onChange={(e) => setFavoriteTeam(e.target.value)} className="w-full rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper focus:border-gold/50 focus:outline-none">
              <option value="">None</option>
              {teams.map((t) => (
                <option key={t.code} value={t.code}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>
        <button onClick={save} className="mt-4 rounded-xl bg-gold-gradient px-5 py-2 text-sm font-bold text-ink hover:brightness-110">
          Save changes
        </button>
        {saved && <span className="ml-3 text-sm text-emerald-400">Saved</span>}
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </div>

      <SectionTitle>Your prediction history</SectionTitle>
      {preds.length === 0 ? (
        <p className="text-sm text-muted">No predictions yet.</p>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[10px] font-bold uppercase tracking-widest text-muted">
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3">Over</th>
                <th className="px-4 py-3 text-right">Pred / Actual</th>
                <th className="px-4 py-3 text-right">Pts</th>
              </tr>
            </thead>
            <tbody>
              {preds.slice(0, 20).map((p) => (
                <tr key={p.id} className="border-b border-white/5">
                  <td className="px-4 py-2.5 text-paper">{p.match ? `${p.match.teamAName} vs ${p.match.teamBName}` : "—"}</td>
                  <td className="px-4 py-2.5 text-muted">Inn {p.innings} · Ov {p.overNumber + 1}</td>
                  <td className="px-4 py-2.5 text-right text-muted">{bucketLabel(p.predictedBucket ?? p.predictedRuns)} / {p.settled ? p.actualRuns : "…"}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-goldbright">{p.settled ? `+${p.points ?? 0}` : "…"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-10">
        <SectionTitle>Global leaderboard</SectionTitle>
        <LeaderboardTable rows={board.slice(0, 10)} highlightUserId={user.id} />
      </div>
    </div>
  );
}
