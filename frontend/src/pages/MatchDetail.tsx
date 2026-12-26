import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Play, Square, Gauge, Wifi, WifiOff, MapPin } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { MatchSocket } from "../lib/ws";
import { useAuth } from "../context/AuthContext";
import type { BallEvent, ChatMessage, InningsCard, MatchSnapshot, Prediction } from "../lib/types";
import { Scoreboard } from "../components/Scoreboard";
import { CommentaryFeed } from "../components/CommentaryFeed";
import { ChatPanel } from "../components/ChatPanel";
import { PredictionPanel } from "../components/PredictionPanel";
import { AskMatch } from "../components/AskMatch";
import { LiveBadge, Spinner, ErrorBox, EmptyState } from "../components/ui";

type Tab = "score" | "commentary" | "chat" | "predict" | "ask";

export default function MatchDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [snap, setSnap] = useState<MatchSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [tab, setTab] = useState<Tab>("score");
  const [balls, setBalls] = useState<BallEvent[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [aiLines, setAiLines] = useState<{ id: string; text: string; source: string }[]>([]);
  const [myPreds, setMyPreds] = useState<Prediction[]>([]);
  const [simBusy, setSimBusy] = useState(false);
  const socketRef = useRef<MatchSocket | null>(null);
  const matchIdRef = useRef<string>("");

  const loadPredictions = useCallback(() => {
    if (!user) {
      setMyPreds([]);
      return;
    }
    api
      .get<Prediction[]>("/predictions/me")
      .then((all) => setMyPreds(all.filter((p) => p.matchId === matchIdRef.current)))
      .catch(() => setMyPreds([]));
  }, [user]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    api
      .get<MatchSnapshot>(`/matches/slug/${slug}`)
      .then((data) => {
        if (cancelled) return;
        setSnap(data);
        matchIdRef.current = data.match.id;
        // Load recent balls for commentary feed
        api
          .get<BallEvent[]>(`/matches/slug/${slug}/balls?after=0`)
          .then((b) => setBalls(b.slice(-80)))
          .catch(() => undefined);
        api
          .get<{ id: string; kind: string; text: string; source: string }[]>(`/matches/${data.match.id}/ai-commentary`)
          .then((items) => setAiLines(items.filter((i) => i.kind === "ball").slice(-20)))
          .catch(() => undefined);
      })
      .catch((e) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions, snap?.match.id]);

  // WebSocket lifecycle
  useEffect(() => {
    if (!snap) return;
    const matchId = snap.match.id;
    const socket = new MatchSocket(matchId, {
      onSnapshot: (data) => {
        setSnap(data);
        matchIdRef.current = data.match.id;
      },
      onBall: (ball) => {
        setBalls((prev) => [...prev.slice(-120), ball]);
        // Refresh scoreboard on every delivery for a live feel.
        api.get<MatchSnapshot>(`/matches/${matchId}`).then(setSnap).catch(() => undefined);
      },
      onState: () => {
        // Innings break / match end / live — refresh full snapshot.
        api.get<MatchSnapshot>(`/matches/${matchId}`).then(setSnap).catch(() => undefined);
      },
      onChat: (msg) => setChat((prev) => [...prev.slice(-80), msg]),
      onAi: (data) => {
        if (data.kind === "ball_commentary") {
          setAiLines((prev) => [...prev.slice(-30), { id: `ai-${data.sequence}`, text: data.text, source: data.source }]);
        }
      },
      onStatus: setConnected,
    });
    socketRef.current = socket;
    socket.connect();
    return () => socket.close();
  }, [snap?.match.id]);

  // Periodically refresh snapshot while live so scoreboard stays accurate between state events.
  useEffect(() => {
    if (!snap || (snap.match.status !== "LIVE" && snap.match.status !== "INNINGS_BREAK")) return;
    const id = window.setInterval(() => {
      api.get<MatchSnapshot>(`/matches/${snap.match.id}`).then(setSnap).catch(() => undefined);
    }, 8000);
    return () => clearInterval(id);
  }, [snap?.match.id, snap?.match.status]);

  async function simAction(action: "start" | "stop" | "step") {
    if (!snap) return;
    setSimBusy(true);
    try {
      if (action === "step") await api.post(`/matches/${snap.match.id}/step`);
      else if (action === "start") await api.post(`/matches/${snap.match.id}/simulator/start`, { speedMs: 1500 });
      else await api.post(`/matches/${snap.match.id}/simulator/stop`);
      const fresh = await api.get<MatchSnapshot>(`/matches/${snap.match.id}`);
      setSnap(fresh);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : "Simulator action failed");
    } finally {
      setSimBusy(false);
    }
  }

  if (error) return <div className="mx-auto max-w-4xl px-4 py-16"><ErrorBox message={error} /></div>;
  if (!snap) return <Spinner label="Loading match centre…" />;

  const { match, innings, requiredRate } = snap;
  const isAdmin = user?.role === "ADMIN";
  const matchLive = match.status === "LIVE" || match.status === "INNINGS_BREAK";

  const tabs: { id: Tab; label: string }[] = [
    { id: "score", label: "Scorecard" },
    { id: "commentary", label: "Commentary" },
    { id: "chat", label: "Chat" },
    { id: "predict", label: "Predict" },
    { id: "ask", label: "Ask AI" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Link to="/matches" className="mb-4 inline-flex items-center gap-1 text-sm text-muted transition hover:text-goldbright">
        <ArrowLeft size={15} /> All matches
      </Link>

      {/* Header */}
      <div className="card mb-6 overflow-hidden">
        <div className="stadium-bg relative p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <LiveBadge status={match.status} />
                <span className="flex items-center gap-1 text-xs text-muted">
                  {connected ? <Wifi size={12} className="text-emerald-400" /> : <WifiOff size={12} className="text-red-400" />}
                  {connected ? "Live connection" : "Offline — showing cached score"}
                </span>
                <span className="flex items-center gap-1 text-xs text-muted">
                  <MapPin size={11} /> {match.venue}, {match.city}
                </span>
              </div>
              <h1 className="font-display text-2xl text-paper sm:text-3xl">
                {match.teamAName} <span className="text-muted">vs</span> {match.teamBName}
              </h1>
              <p className="mt-1 text-sm text-muted">{match.title} · {match.format}</p>
              {match.tossText && <p className="mt-1 text-xs text-goldbright">{match.tossText}</p>}
              {match.resultText && (
                <motion.p initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mt-2 font-display text-lg text-gold-metal">
                  {match.resultText}
                </motion.p>
              )}
            </div>

            {/* Admin simulator controls */}
            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gold/30 bg-ink/70 p-2">
                <span className="px-1 text-[10px] font-bold uppercase tracking-wider text-gold">Sim</span>
                <button onClick={() => simAction("step")} disabled={simBusy || match.status === "COMPLETED"} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold text-paper hover:border-gold/50 disabled:opacity-40">
                  +1 ball
                </button>
                {snap.simulator?.running ? (
                  <button onClick={() => simAction("stop")} disabled={simBusy} className="flex items-center gap-1 rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/30 disabled:opacity-40">
                    <Square size={11} /> Stop
                  </button>
                ) : (
                  <button onClick={() => simAction("start")} disabled={simBusy || match.status === "COMPLETED"} className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-40">
                    <Play size={11} /> Auto
                  </button>
                )}
                {snap.simulator?.running && (
                  <span className="flex items-center gap-1 text-[10px] text-muted">
                    <Gauge size={11} /> {snap.simulator.speedMs}ms
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-charcoal p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition ${
              tab === t.id ? "bg-gold-gradient text-ink" : "text-muted hover:text-paper"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {tab === "score" && (
            <Scoreboard
              match={match}
              innings={innings as InningsCard[]}
              requiredRate={requiredRate}
              recentBalls={balls.filter((b) => b.innings === (match.currentInnings || 1)).slice(-12)}
            />
          )}
          {tab === "commentary" && <CommentaryFeed balls={balls} aiLines={aiLines} />}
          {tab === "chat" && <ChatPanel matchId={match.id} liveMessages={chat} matchLive={matchLive} />}
          {tab === "predict" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <PredictionPanel
                matchId={match.id}
                currentInnings={match.currentInnings}
                matchStatus={match.status}
                oversLimit={match.oversLimit}
                latestSequence={snap.latestSequence}
                myPredictions={myPreds}
                onPredicted={loadPredictions}
              />
              <div className="card p-4">
                <h3 className="mb-3 font-display text-sm tracking-wide text-paper">Your predictions</h3>
                {myPreds.filter((p) => p.matchId === match.id).length === 0 ? (
                  <EmptyState title="No predictions yet" hint="Predict the next over to earn points." />
                ) : (
                  <div className="space-y-2">
                    {myPreds
                      .filter((p) => p.matchId === match.id)
                      .slice(0, 10)
                      .map((p) => (
                        <div key={p.id} className="flex items-center justify-between rounded-lg bg-ink/50 px-3 py-2 text-sm">
                          <span className="text-muted">
                            Inn {p.innings} · Over {p.overNumber + 1}
                          </span>
                          <span className="text-paper">
                            Pred {p.predictedRuns}
                            {p.settled && p.actualRuns != null && (
                              <span className="ml-2 text-muted">
                                Actual {p.actualRuns} · <b className="text-goldbright">+{p.points ?? 0} pts</b>
                              </span>
                            )}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {tab === "ask" && <AskMatch matchId={match.id} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
