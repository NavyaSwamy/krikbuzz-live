import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Trophy, MessageSquare, Activity, Play, Square, Plus, Radio, Zap } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { MatchSnapshot, TeamProfile } from "../lib/types";
import { SectionTitle, Spinner, ErrorBox, LiveBadge } from "../components/ui";

interface Stats {
  users: number;
  matches: number;
  balls: number;
  predictions: number;
  messages: number;
  liveMatches: { id: string; title: string; status: string; slug: string }[];
}

interface AdminChat {
  id: string;
  body: string;
  status: string;
  moderationReason: string | null;
  createdAt: string;
  user: { username: string; displayName: string };
  match: { title: string; slug: string };
}

interface Overview {
  matches: {
    id: string; slug: string; title: string; status: string; teamAName: string; teamBName: string;
    currentInnings: number; target: number | null; resultText: string | null; updatedAt: string;
    _count: { balls: number };
  }[];
  recentBalls: {
    sequence: number; matchId: string; innings: number; overNumber: number; ballInOver: number;
    batsman: string; bowler: string; totalRuns: number; wicket: boolean; createdAt: string;
    match: { slug: string; title: string };
  }[];
  recentActivity: {
    id: string; type: string; createdAt: string;
    user: { username: string; displayName: string } | null;
    match: { slug: string; title: string } | null;
  }[];
  wsClients: { matchId: string; slug: string; title: string; clients: number }[];
}

export default function Admin() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [chat, setChat] = useState<AdminChat[]>([]);
  const [chatFilter, setChatFilter] = useState<"" | "REJECTED" | "APPROVED">("");
  const [teams, setTeams] = useState<TeamProfile[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ slug: "", title: "", venue: "", city: "", teamACode: "", teamBCode: "", tossWinnerCode: "", tossDecision: "BAT" as "BAT" | "BOWL" });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    api.get<Stats>("/admin/stats").then(setStats).catch((e) => setError(e.message));
    api.get<Overview>("/admin/overview").then(setOverview).catch(() => undefined);
    api.get<AdminChat[]>(`/admin/chat${chatFilter ? `?status=${chatFilter}` : ""}`).then(setChat).catch(() => undefined);
    api.get<TeamProfile[]>("/matches/teams").then(setTeams).catch(() => undefined);
  };

  useEffect(load, [chatFilter]);

  if (user && user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl text-paper">Admin only</h1>
        <p className="mt-2 text-muted">You don't have permission to view this page.</p>
      </div>
    );
  }

  async function simControl(matchId: string, action: "start" | "stop" | "step") {
    try {
      if (action === "start") await api.post(`/matches/${matchId}/simulator/start`, { speedMs: 1200 });
      else if (action === "stop") await api.post(`/matches/${matchId}/simulator/stop`);
      else await api.post(`/matches/${matchId}/step`);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Action failed");
    }
  }

  async function createMatch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/matches", { ...form, tossWinnerCode: form.tossWinnerCode || undefined });
      setNotice("Match created.");
      setShowCreate(false);
      setForm({ slug: "", title: "", venue: "", city: "", teamACode: "", teamBCode: "", tossWinnerCode: "", tossDecision: "BAT" });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Create failed");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <SectionTitle>Admin dashboard</SectionTitle>
      {error && <ErrorBox message={error} onRetry={load} />}
      {notice && <p className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{notice}</p>}
      {!stats && !error && <Spinner />}

      {stats && (
        <>
          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[
              { icon: Users, label: "Users", value: stats.users },
              { icon: Trophy, label: "Matches", value: stats.matches },
              { icon: Activity, label: "Balls bowled", value: stats.balls },
              { icon: Trophy, label: "Predictions", value: stats.predictions },
              { icon: MessageSquare, label: "Chat msgs", value: stats.messages },
            ].map((s) => (
              <div key={s.label} className="card p-4 text-center">
                <s.icon size={18} className="mx-auto mb-1 text-gold" />
                <p className="font-display text-2xl text-paper">{s.value}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Live ops: match status, deliveries, WS clients */}
          {overview && (
            <>
              <SectionTitle
                right={
                  overview.wsClients.length > 0 ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-emerald-400">
                      <Radio size={12} /> {overview.wsClients.reduce((s, c) => s + c.clients, 0)} connected
                    </span>
                  ) : undefined
                }
              >
                Live operations
              </SectionTitle>
              <div className="mb-8 grid gap-4 lg:grid-cols-3">
                {/* Match status + deliveries */}
                <div className="card p-4 lg:col-span-1">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Match status</p>
                  <div className="space-y-2">
                    {overview.matches.slice(0, 8).map((m) => (
                      <div key={m.id} className="flex items-center justify-between rounded-lg bg-ink/50 px-3 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate text-paper">{m.title}</p>
                          <p className="text-[10px] text-muted">{m.teamAName} vs {m.teamBName} · {m._count.balls} balls</p>
                        </div>
                        <LiveBadge status={m.status} />
                      </div>
                    ))}
                    {overview.matches.length === 0 && <p className="text-xs text-muted">No matches yet.</p>}
                  </div>
                </div>

                {/* Recent deliveries */}
                <div className="card p-4 lg:col-span-1">
                  <p className="mb-3 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-muted">
                    <Zap size={11} className="text-gold" /> Recent deliveries
                  </p>
                  <div className="max-h-64 space-y-1.5 overflow-y-auto">
                    {overview.recentBalls.map((b) => (
                      <div key={`${b.matchId}-${b.sequence}`} className="flex items-center justify-between rounded bg-ink/50 px-2.5 py-1.5 text-xs">
                        <span className="text-muted">
                          {b.match.title.split(" ").slice(0, 2).join(" ")} · Ov {b.overNumber + 1}.{b.ballInOver}
                        </span>
                        <span className="text-paper">
                          {b.batsman.split(" ")[0]} {b.wicket ? "W" : `+${b.totalRuns}`}
                        </span>
                      </div>
                    ))}
                    {overview.recentBalls.length === 0 && <p className="text-xs text-muted">No deliveries yet.</p>}
                  </div>
                </div>

                {/* WS clients + user activity */}
                <div className="card p-4 lg:col-span-1">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">WebSocket clients</p>
                  <div className="mb-4 space-y-1.5">
                    {overview.wsClients.map((c) => (
                      <div key={c.matchId} className="flex items-center justify-between rounded bg-ink/50 px-2.5 py-1.5 text-xs">
                        <span className="truncate text-paper">{c.title}</span>
                        <span className="font-bold text-emerald-400">{c.clients} online</span>
                      </div>
                    ))}
                    {overview.wsClients.length === 0 && <p className="text-xs text-muted">No live rooms.</p>}
                  </div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">User activity</p>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto">
                    {overview.recentActivity.map((a) => (
                      <div key={a.id} className="rounded bg-ink/50 px-2.5 py-1.5 text-xs">
                        <span className="text-goldbright">{a.user?.displayName ?? "anon"}</span>{" "}
                        <span className="text-muted">{a.type.replace(/_/g, " ")}</span>
                      </div>
                    ))}
                    {overview.recentActivity.length === 0 && <p className="text-xs text-muted">No activity yet.</p>}
                  </div>
                </div>
              </div>
            </>
          )}

          <SectionTitle
            right={
              <button onClick={() => setShowCreate((v) => !v)} className="flex items-center gap-1 rounded-lg bg-gold-gradient px-3 py-1.5 text-xs font-bold text-ink">
                <Plus size={13} /> New match
              </button>
            }
          >
            Matches & simulator
          </SectionTitle>

          {showCreate && (
            <form onSubmit={createMatch} className="card mb-6 grid gap-3 p-5 sm:grid-cols-2">
              <input required placeholder="Slug (e.g. hh-vs-mt)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper" />
              <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper" />
              <input required placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper" />
              <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper" />
              <select required value={form.teamACode} onChange={(e) => setForm({ ...form, teamACode: e.target.value })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper">
                <option value="">Team A</option>
                {teams.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
              </select>
              <select required value={form.teamBCode} onChange={(e) => setForm({ ...form, teamBCode: e.target.value })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper">
                <option value="">Team B</option>
                {teams.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
              </select>
              <select value={form.tossWinnerCode} onChange={(e) => setForm({ ...form, tossWinnerCode: e.target.value })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper">
                <option value="">Toss winner (optional)</option>
                {teams.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
              </select>
              <select value={form.tossDecision} onChange={(e) => setForm({ ...form, tossDecision: e.target.value as "BAT" | "BOWL" })} className="rounded-xl border border-white/10 bg-ink px-3 py-2 text-sm text-paper">
                <option value="BAT">Bat first</option>
                <option value="BOWL">Bowl first</option>
              </select>
              <button className="rounded-xl bg-gold-gradient py-2 text-sm font-bold text-ink sm:col-span-2">Create match</button>
            </form>
          )}

          <div className="mb-10 space-y-3">
            {stats.liveMatches.length === 0 && <p className="text-sm text-muted">No live matches right now.</p>}
            {stats.liveMatches.map((m) => (
              <div key={m.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold text-paper">{m.title}</p>
                  <LiveBadge status={m.status} />
                </div>
                <div className="flex gap-2">
                  <Link to={`/matches/${m.slug}`} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold text-paper hover:border-gold/50">Open</Link>
                  <button onClick={() => simControl(m.id, "step")} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold text-paper hover:border-gold/50"><Play size={11} /> Step</button>
                  <button onClick={() => simControl(m.id, "start")} className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30">Auto</button>
                  <button onClick={() => simControl(m.id, "stop")} className="flex items-center gap-1 rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/30"><Square size={11} /> Stop</button>
                </div>
              </div>
            ))}
          </div>

          <SectionTitle
            right={
              <div className="flex gap-2">
                {(["", "REJECTED", "APPROVED"] as const).map((f) => (
                  <button key={f || "all"} onClick={() => setChatFilter(f)} className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${chatFilter === f ? "bg-gold-gradient text-ink" : "border border-white/10 text-muted"}`}>
                    {f || "All"}
                  </button>
                ))}
              </div>
            }
          >
            Chat moderation
          </SectionTitle>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-[10px] font-bold uppercase tracking-widest text-muted">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Match</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reason</th>
                </tr>
              </thead>
              <tbody>
                {chat.map((m) => (
                  <tr key={m.id} className="border-b border-white/5">
                    <td className="px-4 py-2.5 text-paper">{m.user.displayName}</td>
                    <td className="max-w-xs truncate px-4 py-2.5 text-muted">{m.body}</td>
                    <td className="px-4 py-2.5 text-muted">{m.match.title}</td>
                    <td className={`px-4 py-2.5 font-bold ${m.status === "APPROVED" ? "text-emerald-400" : "text-red-400"}`}>{m.status}</td>
                    <td className="px-4 py-2.5 text-xs text-muted">{m.moderationReason ?? "—"}</td>
                  </tr>
                ))}
                {chat.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No messages</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
