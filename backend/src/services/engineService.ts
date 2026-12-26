import { prisma } from "../lib/prisma.js";
import { withMatchLock } from "../lib/lock.js";
import { HttpError } from "../lib/errors.js";
import { planNext, sides } from "../domain/engine.js";
import { rngFor } from "../domain/rng.js";
import { minimumOpenOver, overRuns, pointsForBucket } from "../domain/scoring.js";
import { toEngineMatch, toRecordedBall, getMatchOrThrow, matchSnapshot } from "./matchService.js";
import { broadcast } from "../ws/hub.js";
import { queueAiBallCommentary, queueAiInningsSummary } from "./aiService.js";
import { leaderboard } from "./predictionService.js";
import { TEAMS } from "../domain/teams.js";
import type { Match } from "@prisma/client";

const timers = new Map<string, NodeJS.Timeout>();

/** The demo match runs forever: one event every DEMO_SPEED_MS until an admin stops it. */
export const DEMO_MATCH_ID = "demo";
const DEMO_SPEED_MS = 2000;

/** Wipe deliveries/innings and return the demo match to SCHEDULED for a fresh game.
 *  Settled predictions are kept so the leaderboard persists across resets;
 *  fresh demo predictions are placed on over 0 so it repopulates each cycle. */
async function resetDemoMatch(matchId: string) {
  await prisma.$transaction([
    prisma.ball.deleteMany({ where: { matchId } }),
    prisma.innings.deleteMany({ where: { matchId } }),
    prisma.prediction.deleteMany({ where: { matchId, settled: false } }), // unsettled only; settled rows keep leaderboard history
    prisma.aiCommentary.deleteMany({ where: { matchId } }),
    prisma.simulatorState.deleteMany({ where: { matchId } }),
  ]);
  await prisma.match.update({
    where: { id: matchId },
    data: { status: "SCHEDULED", currentInnings: 1, target: null, resultText: null, battingFirst: null },
  });

  // Auto-place demo predictions on the new game's first open over.
  try {
    const fans = await prisma.user.findMany({ where: { role: "FAN" }, select: { id: true }, take: 4 });
    const buckets = [0, 1, 2, 1];
    for (let i = 0; i < fans.length; i += 1) {
      const exists = await prisma.prediction.findFirst({
        where: { userId: fans[i].id, matchId, innings: 1, overNumber: 0 },
      });
      if (exists) continue;
      await prisma.prediction.create({
        data: {
          userId: fans[i].id,
          matchId,
          innings: 1,
          overNumber: 0,
          predictedRuns: buckets[i % buckets.length],
          predictedBucket: buckets[i % buckets.length],
        },
      });
    }
  } catch {
    // Non-fatal: predictions are a demo convenience, never block the reset.
  }

  broadcast(matchId, "state", { status: "SCHEDULED", reset: true });
}

/**
 * Guarantee the demo match exists and its simulator is running at <= 3s per ball.
 * Called once at server boot; safe to call again (idempotent).
 */
export async function ensureDemoMatch() {
  let match = await prisma.match.findUnique({ where: { id: DEMO_MATCH_ID } });
  if (!match) {
    const teamA = TEAMS[0];
    const teamB = TEAMS[1];
    match = await prisma.match.create({
      data: {
        id: DEMO_MATCH_ID,
        slug: "demo",
        title: "Demo Match — Hyderabad Hawks vs Mumbai Tide",
        venue: "Krikbuzz Arena",
        city: "Mumbai",
        format: "T20",
        oversLimit: 20,
        teamACode: teamA.code,
        teamAName: teamA.name,
        teamBCode: teamB.code,
        teamBName: teamB.name,
        squadA: teamA.players,
        squadB: teamB.players,
        tossWinnerCode: teamA.code,
        tossDecision: "BAT",
        battingFirst: teamA.code,
      },
    });
  }
  if (match.status === "COMPLETED") await resetDemoMatch(match.id);

  const sim = await prisma.simulatorState.findUnique({ where: { matchId: match.id } });
  if (!sim?.running || sim.speedMs > 3000) {
    await startSimulator(match.id, DEMO_SPEED_MS);
  } else {
    schedule(match.id, sim.speedMs);
  }
}

async function loadBalls(matchId: string) {
  const rows = await prisma.ball.findMany({ where: { matchId }, orderBy: { sequence: "asc" } });
  return rows.map(toRecordedBall);
}

async function upsertInnings(match: Match, innings: number, battingCode: string, bowlingCode: string) {
  const balls = (await loadBalls(match.id)).filter((ball) => ball.innings === innings);
  const runs = balls.reduce((sum, ball) => sum + ball.totalRuns, 0);
  const wickets = balls.filter((ball) => ball.wicket).length;
  const legalBalls = balls.filter((ball) => ball.legalBall).length;
  const extras = balls.reduce((sum, ball) => sum + ball.extras, 0);
  await prisma.innings.upsert({
    where: { matchId_number: { matchId: match.id, number: innings } },
    create: { matchId: match.id, number: innings, battingCode, bowlingCode, runs, wickets, legalBalls, extras },
    update: { runs, wickets, legalBalls, extras },
  });
}

/** Settle every prediction whose over has just completed. Returns settled count. */
async function settleCompletedOvers(matchId: string, innings: number, oversLimit: number): Promise<number> {
  const balls = await prisma.ball.findMany({ where: { matchId, innings } });
  const openOver = minimumOpenOver(balls, oversLimit);
  // An over is complete when the next open over is beyond it, i.e. it has 6 legal balls or innings ended.
  const completedOvers = new Set<number>();
  const byOver = new Map<number, typeof balls>();
  for (const ball of balls) {
    const list = byOver.get(ball.overNumber) ?? [];
    list.push(ball);
    byOver.set(ball.overNumber, list);
  }
  for (const [over, list] of byOver) {
    const legal = list.filter((ball) => ball.legalBall).length;
    if (legal >= 6) completedOvers.add(over);
  }
  // If the innings is over, the last (partial) over also counts as complete.
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (match && (match.status === "COMPLETED" || match.status === "INNINGS_BREAK")) {
    const maxOver = Math.max(0, ...balls.map((ball) => ball.overNumber));
    completedOvers.add(maxOver);
  }

  let settled = 0;
  for (const over of completedOvers) {
    const actual = overRuns(balls, over);
    const pending = await prisma.prediction.findMany({
      where: { matchId, innings, overNumber: over, settled: false },
    });
    for (const pred of pending) {
      const bucket = pred.predictedBucket ?? pred.predictedRuns;
      const points = pointsForBucket(bucket, actual);
      // Update the prediction and record the immutable result in one transaction.
      await prisma.$transaction([
        prisma.prediction.update({
          where: { id: pred.id },
          data: { actualRuns: actual, points, settled: true },
        }),
        prisma.predictionResult.upsert({
          where: { predictionId: pred.id },
          create: { predictionId: pred.id, actualRuns: actual, points },
          update: { actualRuns: actual, points },
        }),
      ]);
      settled += 1;
    }
  }
  void openOver;

  // Snapshot ranks for movement tracking after this settlement batch.
  if (settled > 0 && matchId) {
    try {
      const board = await leaderboard(matchId, 100);
      await prisma.$transaction(
        board.map((row) =>
          prisma.rankEntry.upsert({
            where: { userId_matchId: { userId: row.userId, matchId } },
            create: { userId: row.userId, matchId, rank: row.rank, points: row.points },
            update: { rank: row.rank, points: row.points },
          }),
        ),
      );
    } catch (error) {
      console.warn("[engine] rank snapshot failed:", error instanceof Error ? error.message : error);
    }
  }
  return settled;
}

/** Advance the match by exactly one event: a delivery, an innings break, or match end. */
export async function stepMatch(matchId: string): Promise<{ kind: string; sequence?: number }> {
  return withMatchLock(matchId, async () => {
    let match = await getMatchOrThrow(matchId);
    if (match.status === "COMPLETED") return { kind: "match_end" };

    // First step goes live: pick the batting side if the toss was never set.
    if (match.status === "SCHEDULED") {
      const battingFirst = match.battingFirst ?? (Math.random() < 0.5 ? match.teamACode : match.teamBCode);
      match = await prisma.match.update({
        where: { id: matchId },
        data: { status: "LIVE", battingFirst },
      });
      broadcast(matchId, "state", { status: "LIVE" });
    }

    const sim = await prisma.simulatorState.findUnique({ where: { matchId } });
    const seed = sim?.seed ?? 12345;
    const balls = await loadBalls(matchId);
    const engine = toEngineMatch(match);
    const plan = planNext(engine, balls, rngFor(seed, balls.length + 1));

    if (plan.kind === "delivery") {
      const ball = plan.ball;
      const sequence = balls.length + 1;
      const row = await prisma.ball.create({
        data: {
          matchId,
          sequence,
          innings: ball.innings,
          overNumber: ball.overNumber,
          ballInOver: ball.ballInOver,
          legalBall: ball.legalBall,
          batsman: ball.batsman,
          nonStriker: ball.nonStriker,
          bowler: ball.bowler,
          runsOffBat: ball.runsOffBat,
          extras: ball.extras,
          extraType: ball.extraType,
          totalRuns: ball.totalRuns,
          wicket: ball.wicket,
          dismissal: ball.dismissal,
          dismissedPlayer: ball.dismissedPlayer,
          commentary: ball.commentary,
        },
      });

      const side = sides(engine, ball.innings);
      await upsertInnings(match, ball.innings, side.battingCode, side.bowlingCode);

      // Settle predictions when this delivery completed an over (6th legal ball) or ended the innings.
      const inningsBalls = [...balls, toRecordedBall(row)].filter((b) => b.innings === ball.innings);
      const legalInOver = inningsBalls.filter((b) => b.overNumber === ball.overNumber && b.legalBall).length;
      const inningsEnded =
        inningsBalls.filter((b) => b.wicket).length >= 10 ||
        inningsBalls.filter((b) => b.legalBall).length >= engine.oversLimit * 6 ||
        (ball.innings === 2 && engine.target != null && inningsBalls.reduce((s, b) => s + b.totalRuns, 0) >= engine.target);
      if (legalInOver >= 6 || inningsEnded) {
        await settleCompletedOvers(matchId, ball.innings, engine.oversLimit);
      }

      broadcast(matchId, "ball", { ball: toRecordedBall(row) }, row.sequence);
      queueAiBallCommentary(matchId, row.sequence);
      return { kind: "delivery", sequence: row.sequence };
    }

    if (plan.kind === "innings_break") {
      const updated = await prisma.match.update({
        where: { id: matchId },
        data: { status: "INNINGS_BREAK", currentInnings: 2, target: plan.target },
      });
      await prisma.aiCommentary.create({
        data: { matchId, kind: "innings_break", text: plan.summary, source: "engine" },
      });
      broadcast(matchId, "state", { status: "INNINGS_BREAK", target: plan.target, summary: plan.summary });
      queueAiInningsSummary(matchId, plan.summary);
      return { kind: "innings_break" };
    }

    // match_end
    const updated = await prisma.match.update({
      where: { id: matchId },
      data: { status: "COMPLETED", resultText: plan.resultText, currentInnings: Math.max(match.currentInnings, 2) },
    });
    await settleCompletedOvers(matchId, 2, engine.oversLimit);
    await prisma.aiCommentary.create({
      data: { matchId, kind: "match_end", text: plan.resultText, source: "engine" },
    });
    broadcast(matchId, "state", { status: "COMPLETED", resultText: plan.resultText });
    queueAiInningsSummary(matchId, `Match finished: ${plan.resultText}`);
    return { kind: "match_end" };
  });
}

export async function startSimulator(matchId: string, speedMs?: number) {
  const match = await getMatchOrThrow(matchId);
  if (match.status === "COMPLETED") throw new HttpError(409, "Match already completed");
  const existing = await prisma.simulatorState.findUnique({ where: { matchId } });
  const speed = speedMs ?? existing?.speedMs ?? 1200;
  await prisma.simulatorState.upsert({
    where: { matchId },
    create: { matchId, running: true, speedMs: speed, seed: Math.floor(Math.random() * 2 ** 31) },
    update: { running: true, speedMs: speed },
  });
  if (match.status === "SCHEDULED") {
    await prisma.match.update({
      where: { id: matchId },
      data: { status: "LIVE", battingFirst: match.battingFirst ?? (Math.random() < 0.5 ? match.teamACode : match.teamBCode) },
    });
    const codes = match.battingFirst ?? null;
    void codes;
    broadcast(matchId, "state", { status: "LIVE" });
  }
  schedule(matchId, speed);
  return { running: true, speedMs: speed };
}

export async function stopSimulator(matchId: string) {
  await prisma.simulatorState.upsert({
    where: { matchId },
    create: { matchId, running: false, seed: 1 },
    update: { running: false },
  });
  const timer = timers.get(matchId);
  if (timer) clearInterval(timer);
  timers.delete(matchId);
  return { running: false };
}

export async function setSimulatorSpeed(matchId: string, speedMs: number) {
  const clamped = Math.min(10000, Math.max(100, Math.floor(speedMs)));
  await prisma.simulatorState.upsert({
    where: { matchId },
    create: { matchId, running: false, speedMs: clamped, seed: 1 },
    update: { speedMs: clamped },
  });
  const sim = await prisma.simulatorState.findUnique({ where: { matchId } });
  if (sim?.running) schedule(matchId, clamped);
  return { speedMs: clamped };
}

function schedule(matchId: string, speedMs: number) {
  const existing = timers.get(matchId);
  if (existing) clearInterval(existing);
  const timer = setInterval(async () => {
    try {
      const result = await stepMatch(matchId);
      if (result.kind === "match_end") {
        if (matchId === DEMO_MATCH_ID) {
          // Demo match never ends: reset and keep the simulator running.
          await resetDemoMatch(matchId);
        } else {
          const sim = await prisma.simulatorState.findUnique({ where: { matchId } });
          if (sim?.running) await stopSimulator(matchId);
        }
      }
    } catch (error) {
      console.error(`[simulator] step failed for ${matchId}:`, error);
      await stopSimulator(matchId).catch(() => undefined);
    }
  }, speedMs);
  timer.unref?.();
  timers.set(matchId, timer);
}

/** Resume simulators that were running before a server restart. */
export async function resumeSimulators() {
  const running = await prisma.simulatorState.findMany({ where: { running: true } });
  for (const sim of running) {
    const match = await prisma.match.findUnique({ where: { id: sim.matchId } });
    if (match && match.status !== "COMPLETED") schedule(sim.matchId, sim.speedMs);
    else await stopSimulator(sim.matchId);
  }
}

export { matchSnapshot };
