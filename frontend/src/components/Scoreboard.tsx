import { useState } from "react";
import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import type { BallEvent, InningsCard, MatchMeta } from "../lib/types";
import { teamColor, teamJersey, teamGlow } from "../lib/teams";

interface Props {
  match: MatchMeta;
  innings: InningsCard[];
  requiredRate: { runs: number; balls: number; rate: number | null } | null;
  recentBalls?: BallEvent[];
}

function oversLabel(legalBalls: number) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function ballChipLabel(ball: BallEvent): string {
  if (ball.wicket) return "W";
  if (ball.extraType === "WIDE") return "wd";
  if (ball.extraType === "NO_BALL") return "nb";
  if (ball.extraType === "BYE" || ball.extraType === "LEG_BYE") return `${ball.extras}b`;
  return String(ball.totalRuns);
}

function TeamCrest({ code, name }: { code: string; name: string }) {
  const color = teamColor(code);
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="flex h-11 w-11 items-center justify-center rounded-xl font-display text-xs text-white"
        style={{
          background: teamJersey(code),
          boxShadow: `0 0 22px ${teamGlow(code)}, inset 0 1px 0 rgba(255,255,255,0.25)`,
          border: `1px solid ${color}66`,
        }}
      >
        {code}
      </span>
      <div>
        <p className="text-sm font-bold text-paper">{name}</p>
        <p className="text-[10px] uppercase tracking-wider" style={{ color }}>{code} · T20</p>
      </div>
    </div>
  );
}

export function Scoreboard({ match, innings, requiredRate, recentBalls = [] }: Props) {
  const [tab, setTab] = useState<number>(innings.length ? innings[innings.length - 1].innings : 1);
  const current = innings.find((i) => i.innings === tab) ?? innings[0];

  if (!current) {
    return (
      <div className="card p-8 text-center text-muted">
        <p className="font-display text-paper">Match yet to begin</p>
        <p className="mt-1 text-sm">The scoreboard will appear here ball by ball.</p>
      </div>
    );
  }

  const chartData = current.overSummaries.map((o) => ({ over: `${o.overNumber + 1}`, runs: o.cumulative, wkts: o.wickets }));
  const lastBall = recentBalls.length ? recentBalls[recentBalls.length - 1] : null;
  const lastSix = recentBalls.slice(-6);
  const flashClass = lastBall?.wicket ? "flash-wicket" : lastBall && lastBall.totalRuns === 6 ? "flash-six" : lastBall && lastBall.totalRuns === 4 ? "flash-four" : "";

  return (
    <div className="card overflow-hidden">
      {/* Score header */}
      <div className={`border-b border-white/10 bg-ink/50 p-4 transition-shadow duration-500 sm:p-5 ${flashClass}`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <TeamCrest code={current.battingCode} name={current.battingName} />
              <span className="text-xs text-muted">vs</span>
              <TeamCrest code={current.bowlingCode} name={current.bowlingName} />
            </div>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-muted">{current.battingName} innings</p>
            <p className="mt-1 font-display text-4xl text-paper sm:text-5xl">
              <motion.span
                key={`${current.runs}-${current.wickets}`}
                initial={{ scale: 1.15, color: "#F5C542" }}
                animate={{ scale: 1, color: "#F5F5F5" }}
                transition={{ duration: 0.4 }}
                className="inline-block"
              >
                {current.runs}
              </motion.span>
              <span className="text-gold">/{current.wickets}</span>
              <span className="ml-2 text-lg font-normal text-muted">({current.overs} ov)</span>
            </p>
            <p className="mt-1 text-xs text-muted">
              RR {current.runRate.toFixed(2)} · Extras {current.extras} · Partnership {current.partnership.runs} ({current.partnership.balls}b)
            </p>
          </div>
          <div className="text-right text-xs text-muted">
            {match.target != null && current.innings === 2 && (
              <p>
                Target <span className="font-bold text-goldbright">{match.target}</span>
              </p>
            )}
            {requiredRate && current.innings === 2 && !current.complete && (
              <p className="mt-1">
                Need <span className="font-bold text-paper">{requiredRate.runs}</span> off {requiredRate.balls} balls
                {requiredRate.rate != null && <> · RR <span className="font-bold text-goldbright">{requiredRate.rate.toFixed(2)}</span></>}
              </p>
            )}
            {current.complete && <p className="font-semibold text-goldbright">Innings complete</p>}
          </div>
        </div>

        {/* Innings tabs */}
        {innings.length > 1 && (
          <div className="mt-3 flex gap-2">
            {innings.map((inn) => (
              <button
                key={inn.innings}
                onClick={() => setTab(inn.innings)}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                  tab === inn.innings ? "bg-gold-gradient text-ink" : "border border-white/10 text-muted hover:text-paper"
                }`}
              >
                Inn {inn.innings} · {inn.runs}/{inn.wickets}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Last six deliveries */}
      {lastSix.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 px-4 py-3">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-muted">Last {lastSix.length}</span>
          {lastSix.map((ball) => {
            const label = ballChipLabel(ball);
            const isBoundary = ball.totalRuns === 4 || ball.totalRuns === 6;
            return (
              <span
                key={ball.sequence}
                title={ball.commentary}
                className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                  ball.wicket
                    ? "bg-red-500/80 text-white"
                    : isBoundary
                      ? "bg-gold-gradient text-ink"
                      : "bg-white/10 text-paper"
                }`}
              >
                {label}
              </span>
            );
          })}
          {current.thisOver.length > 0 && (
            <span className="ml-2 flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted">This over</span>
              {current.thisOver.map((chip) => (
                <span
                  key={chip.sequence}
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                    chip.label === "W" ? "bg-red-500/80 text-white" : chip.label.includes("4") || chip.label.includes("6") ? "bg-gold-gradient text-ink" : "bg-white/5 text-muted"
                  }`}
                >
                  {chip.label}
                </span>
              ))}
            </span>
          )}
        </div>
      )}

      {/* Run chart */}
      {chartData.length > 0 && (
        <div className="h-44 border-b border-white/10 px-2 py-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 4, right: 12, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="over" tick={{ fill: "#A1A1AA", fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: "#A1A1AA", fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ background: "#1c1c1c", border: "1px solid rgba(212,175,55,0.3)", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "#F5C542" }}
              />
              <Line type="monotone" dataKey="runs" stroke="#F5C542" strokeWidth={2} dot={{ r: 2, fill: "#F5C542" }} name="Runs" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Batsmen & Bowlers */}
      <div className="grid gap-0 md:grid-cols-2">
        <div className="border-b border-white/10 p-4 md:border-b-0 md:border-r">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gold">Batting · {current.battingName}</p>
          <div className="space-y-1.5">
            {current.batsmen.filter((b) => b.atCrease || b.out || b.runs > 0).map((b) => (
              <div key={b.name} className="flex items-center justify-between rounded-lg bg-ink/50 px-3 py-1.5 text-sm">
                <span className={b.onStrike ? "font-bold text-goldbright" : "text-paper"}>
                  {b.name} {b.onStrike && <span className="text-[10px]">●</span>}
                </span>
                <span className="text-muted">
                  {b.runs} <span className="text-xs">({b.balls})</span>
                  {b.fours > 0 && <span className="ml-1 text-goldbright">{b.fours}×4</span>}
                  {b.sixes > 0 && <span className="ml-1 text-goldbright">{b.sixes}×6</span>}
                  {b.out && b.dismissal && <span className="ml-1 text-xs text-red-400">{b.dismissal}</span>}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gold">Bowling · {current.bowlingName}</p>
          <div className="space-y-1.5">
            {current.bowlers.map((b) => (
              <div key={b.name} className="flex items-center justify-between rounded-lg bg-ink/50 px-3 py-1.5 text-sm">
                <span className="text-paper">{b.name}</span>
                <span className="text-muted">
                  {b.runs}/{b.wickets} <span className="text-xs">({oversLabel(b.legalBalls)})</span>
                  {b.wides > 0 && <span className="ml-1 text-xs text-red-400">{b.wides}wd</span>}
                </span>
              </div>
            ))}
            {current.bowlers.length === 0 && <p className="text-xs text-muted">No deliveries yet</p>}
          </div>
        </div>
      </div>

      {/* Over summary strip */}
      {current.overSummaries.length > 0 && (
        <div className="border-t border-white/10 px-4 py-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted">Over-by-over</p>
          <div className="flex flex-wrap gap-1.5">
            {current.overSummaries.map((o) => (
              <span
                key={o.overNumber}
                className="rounded-md border border-white/10 bg-ink/60 px-2 py-1 text-[11px] text-muted"
                style={o.wickets > 0 ? { borderColor: "rgba(248,113,113,0.4)", color: "#fca5a5" } : {}}
              >
                {o.overNumber + 1}: {o.runs}
                {o.wickets > 0 && `/${o.wickets}`}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
