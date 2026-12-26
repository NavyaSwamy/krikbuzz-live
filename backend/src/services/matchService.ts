import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/errors.js";
import { buildInnings, requiredRate } from "../domain/scorecard.js";
import { oversText, runRate, sides } from "../domain/engine.js";
import type { EngineMatch, RecordedBall } from "../domain/types.js";
import type { Match, Ball, Innings } from "@prisma/client";

export function toEngineMatch(match: Match): EngineMatch {
  return {
    teamACode: match.teamACode,
    teamAName: match.teamAName,
    teamBCode: match.teamBCode,
    teamBName: match.teamBName,
    squadA: match.squadA as string[],
    squadB: match.squadB as string[],
    battingFirst: match.battingFirst,
    oversLimit: match.oversLimit,
    currentInnings: match.currentInnings,
    target: match.target,
    status: match.status,
    resultText: match.resultText,
  };
}

export function toRecordedBall(ball: Ball): RecordedBall {
  return {
    sequence: ball.sequence,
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
  };
}

export async function getMatchOrThrow(matchId: string): Promise<Match> {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) throw new HttpError(404, "Match not found");
  return match;
}

export async function getMatchBySlugOrThrow(slug: string): Promise<Match> {
  const match = await prisma.match.findUnique({ where: { slug } });
  if (!match) throw new HttpError(404, "Match not found");
  return match;
}

/** Contract routes use :id — resolve by primary id first, then slug (covers "demo" and slugs). */
export async function getMatchByIdOrSlugOrThrow(idOrSlug: string): Promise<Match> {
  const byId = await prisma.match.findUnique({ where: { id: idOrSlug } });
  if (byId) return byId;
  const bySlug = await prisma.match.findUnique({ where: { slug: idOrSlug } });
  if (bySlug) return bySlug;
  throw new HttpError(404, "Match not found");
}

export async function listMatches() {
  return prisma.match.findMany({
    orderBy: { createdAt: "desc" },
    include: { simulator: true },
  });
}

/** Full match-centre payload: match meta, both innings cards, required rate, recent balls. */
export async function matchSnapshot(match: Match) {
  const [balls, inningsRows, simulator] = await Promise.all([
    prisma.ball.findMany({ where: { matchId: match.id }, orderBy: { sequence: "asc" } }),
    prisma.innings.findMany({ where: { matchId: match.id }, orderBy: { number: "asc" } }),
    prisma.simulatorState.findUnique({ where: { matchId: match.id } }),
  ]);

  const engine = toEngineMatch(match);
  const recorded = balls.map(toRecordedBall);
  const cards = [1, 2]
    .filter((n) => match.currentInnings >= n || inningsRows.some((row) => row.number === n))
    .map((n) => buildInnings(engine, n, recorded));

  const first = cards.find((card) => card.innings === 1);
  const second = cards.find((card) => card.innings === 2);
  const req = requiredRate(engine, cards);

  const tossText = match.tossWinnerCode
    ? `${match.tossWinnerCode} won the toss and elected to ${match.tossDecision === "BAT" ? "bat" : "bowl"} first`
    : null;

  return {
    match: {
      id: match.id,
      slug: match.slug,
      title: match.title,
      venue: match.venue,
      city: match.city,
      format: match.format,
      status: match.status,
      teamACode: match.teamACode,
      teamAName: match.teamAName,
      teamBCode: match.teamBCode,
      teamBName: match.teamBName,
      oversLimit: match.oversLimit,
      currentInnings: match.currentInnings,
      target: match.target,
      resultText: match.resultText,
      tossText,
      battingFirst: match.battingFirst,
      tossWinnerCode: match.tossWinnerCode,
      tossDecision: match.tossDecision,
    },
    innings: cards,
    requiredRate: req,
    latestSequence: balls.length ? balls[balls.length - 1].sequence : 0,
    simulator: simulator ? { running: simulator.running, speedMs: simulator.speedMs } : null,
    // Convenience headline fields for list views
    summary: {
      firstRuns: first?.runs ?? null,
      firstWickets: first?.wickets ?? null,
      firstOvers: first?.overs ?? null,
      secondRuns: second?.runs ?? null,
      secondWickets: second?.wickets ?? null,
      secondOvers: second?.overs ?? null,
      ballsBowled: recorded.length,
    },
  };
}

export function inningsFromRow(row: Innings) {
  return {
    number: row.number,
    battingCode: row.battingCode,
    bowlingCode: row.bowlingCode,
    runs: row.runs,
    wickets: row.wickets,
    legalBalls: row.legalBalls,
    overs: oversText(row.legalBalls),
    runRate: runRate(row.runs, row.legalBalls),
    extras: row.extras,
  };
}

export function sideCodes(match: Match): { first: string; second: string } {
  const first = match.battingFirst ?? match.teamACode;
  const second = first === match.teamACode ? match.teamBCode : match.teamACode;
  return { first, second };
}

export { sides };
