import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/errors.js";
import { minimumOpenOver } from "../domain/scoring.js";
import { logActivity } from "./activityService.js";
import { z } from "zod";

const BUCKET_ALIASES: Record<string, 0 | 1 | 2> = { "0-5": 0, "6-10": 1, "11+": 2 };

export const predictionSchema = z
  .object({
    matchId: z.string().min(1),
    innings: z.number().int().min(1).max(2),
    // Accept both "overNumber" (app) and "over" (contract).
    overNumber: z.number().int().min(0).max(19).optional(),
    over: z.number().int().min(0).max(19).optional(),
    // Bucket index: 0 = 0-5 runs, 1 = 6-10 runs, 2 = 11+ runs.
    // Accepts 0|1|2 or contract strings "0-5" | "6-10" | "11+".
    bucket: z.union([z.literal(0), z.literal(1), z.literal(2), z.enum(["0-5", "6-10", "11+"])]),
    note: z.string().trim().max(140).optional(),
  })
  .transform((v) => ({
    matchId: v.matchId,
    innings: v.innings,
    overNumber: (v.overNumber ?? v.over) as number,
    bucket: typeof v.bucket === "string" ? BUCKET_ALIASES[v.bucket] : v.bucket,
    note: v.note,
  }))
  .refine((v) => v.overNumber != null, { message: "over (or overNumber) is required" });

export async function createPrediction(userId: string, input: z.infer<typeof predictionSchema>) {
  const match = await prisma.match.findUnique({ where: { id: input.matchId } });
  if (!match) throw new HttpError(404, "Match not found");
  if (match.status === "COMPLETED") throw new HttpError(409, "Match is completed");

  // The over must still be open: no balls recorded in it yet, and innings must have reached it.
  const balls = await prisma.ball.findMany({
    where: { matchId: match.id, innings: input.innings },
    select: { overNumber: true, legalBall: true },
  });
  const openOver = minimumOpenOver(balls, match.oversLimit);
  if (openOver == null) throw new HttpError(409, "No open overs remaining");
  if (input.overNumber !== openOver) {
    throw new HttpError(409, `Only over ${openOver} is open for predictions`);
  }
  if (input.innings > match.currentInnings && match.currentInnings > 0) {
    throw new HttpError(409, "Second innings has not started");
  }

  try {
    const prediction = await prisma.prediction.create({
      data: {
        userId,
        matchId: match.id,
        innings: input.innings,
        overNumber: input.overNumber,
        predictedRuns: input.bucket,
        predictedBucket: input.bucket,
        note: input.note,
      },
    });
    logActivity({ userId, matchId: match.id, type: "prediction_created", meta: { innings: input.innings, overNumber: input.overNumber, bucket: input.bucket } });
    return prediction;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002") {
      throw new HttpError(409, "You already predicted this over");
    }
    throw error;
  }
}

export async function myPredictions(userId: string, matchId?: string) {
  return prisma.prediction.findMany({
    where: { userId, ...(matchId ? { matchId } : {}) },
    orderBy: { createdAt: "desc" },
    include: { match: { select: { title: true, slug: true, status: true, teamAName: true, teamBName: true } } },
  });
}

export async function matchPredictions(matchId: string) {
  return prisma.prediction.findMany({
    where: { matchId },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { username: true, displayName: true } } },
  });
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  points: number;
  correct: number;
  predictions: number;
  settled: number;
  movement: number;
}

export async function leaderboard(matchId?: string, limit = 50): Promise<LeaderboardRow[]> {
  const rows = await prisma.prediction.groupBy({
    by: ["userId"],
    where: { settled: true, points: { not: null }, ...(matchId ? { matchId } : {}) },
    _sum: { points: true },
    _count: { _all: true },
  });
  const users = await prisma.user.findMany({
    where: { id: { in: rows.map((row) => row.userId) } },
    select: { id: true, username: true, displayName: true, avatarUrl: true },
  });
  const userMap = new Map(users.map((user) => [user.id, user]));

  // Correct predictions = exact bucket (10 points).
  const correctCounts = await prisma.prediction.groupBy({
    by: ["userId"],
    where: { settled: true, points: 10, ...(matchId ? { matchId } : {}) },
    _count: { _all: true },
  });
  const correctMap = new Map(correctCounts.map((row) => [row.userId, row._count._all]));

  const totalCounts = await prisma.prediction.groupBy({
    by: ["userId"],
    where: { ...(matchId ? { matchId } : {}) },
    _count: { _all: true },
  });
  const totalMap = new Map(totalCounts.map((row) => [row.userId, row._count._all]));

  // Previous ranks for movement (per-match only; global movement is 0).
  const prevRanks = matchId
    ? await prisma.rankEntry.findMany({ where: { matchId }, select: { userId: true, rank: true } })
    : [];
  const prevRankMap = new Map(prevRanks.map((r) => [r.userId, r.rank]));

  const sorted = rows
    .map((row) => ({
      userId: row.userId,
      username: userMap.get(row.userId)?.username ?? "fan",
      displayName: userMap.get(row.userId)?.displayName ?? "Fan",
      avatarUrl: userMap.get(row.userId)?.avatarUrl ?? null,
      points: row._sum.points ?? 0,
      correct: correctMap.get(row.userId) ?? 0,
      predictions: totalMap.get(row.userId) ?? 0,
      settled: row._count._all,
    }))
    .sort((a, b) => b.points - a.points || b.correct - a.correct || a.username.localeCompare(b.username));

  return sorted.slice(0, limit).map((row, i) => {
    const rank = i + 1;
    const prev = prevRankMap.get(row.userId);
    return { rank, ...row, movement: prev != null ? prev - rank : 0 };
  });
}
