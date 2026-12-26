import type { Request, Response } from "express";
import { asyncRoute } from "../lib/asyncRoute.js";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/errors.js";
import { getMatchByIdOrSlugOrThrow, getMatchBySlugOrThrow, listMatches, matchSnapshot } from "../services/matchService.js";
import { stepMatch, startSimulator, stopSimulator, setSimulatorSpeed } from "../services/engineService.js";
import { TEAMS } from "../domain/teams.js";
import { z } from "zod";

export const matchController = {
  list: asyncRoute(async (_req: Request, res: Response) => {
    const matches = await listMatches();
    // Attach a light summary without full scorecards for list views.
    const out = await Promise.all(
      matches.map(async (match) => {
        const snap = await matchSnapshot(match);
        return { ...match, snapshot: snap };
      }),
    );
    res.json(out);
  }),

  teams: asyncRoute(async (_req: Request, res: Response) => {
    res.json(TEAMS);
  }),

  bySlug: asyncRoute(async (req: Request, res: Response) => {
    const match = await getMatchBySlugOrThrow(req.params.slug);
    res.json(await matchSnapshot(match));
  }),

  byId: asyncRoute(async (req: Request, res: Response) => {
    const match = await getMatchByIdOrSlugOrThrow(req.params.id);
    res.json(await matchSnapshot(match));
  }),

  balls: asyncRoute(async (req: Request, res: Response) => {
    const match = await getMatchBySlugOrThrow(req.params.slug);
    const after = Number(req.query.after ?? 0);
    const balls = await prisma.ball.findMany({
      where: { matchId: match.id, sequence: { gt: after } },
      orderBy: { sequence: "asc" },
      take: 200,
    });
    res.json(balls);
  }),

  /** Contract: GET /api/matches/:id/balls?since=<seq>&limit=<n> */
  ballsById: asyncRoute(async (req: Request, res: Response) => {
    const match = await getMatchByIdOrSlugOrThrow(req.params.id);
    const since = Math.max(0, Math.floor(Number(req.query.since ?? 0)) || 0);
    const limit = Math.min(500, Math.max(1, Math.floor(Number(req.query.limit ?? 100)) || 100));
    const balls = await prisma.ball.findMany({
      where: { matchId: match.id, sequence: { gt: since } },
      orderBy: { sequence: "asc" },
      take: limit,
    });
    res.json({
      matchId: match.id,
      since,
      count: balls.length,
      latestSequence: balls.length ? balls[balls.length - 1].sequence : since,
      balls,
    });
  }),

  /** Contract: POST /api/matches/:id/simulate — admin-only ball simulator control. */
  simulate: asyncRoute(async (req: Request, res: Response) => {
    const match = await getMatchByIdOrSlugOrThrow(req.params.id);
    const schema = z.object({
      action: z.enum(["step", "start", "stop"]).default("step"),
      speedMs: z.number().int().min(100).max(10000).optional(),
    });
    const { action, speedMs } = schema.parse(req.body ?? {});
    if (action === "step") {
      const result = await stepMatch(match.id);
      res.json({ matchId: match.id, action, ...result });
      return;
    }
    if (action === "start") {
      res.json(await startSimulator(match.id, speedMs));
      return;
    }
    res.json(await stopSimulator(match.id));
  }),

  commentary: asyncRoute(async (req: Request, res: Response) => {
    const match = await getMatchBySlugOrThrow(req.params.slug);
    const items = await prisma.aiCommentary.findMany({
      where: { matchId: match.id },
      orderBy: { createdAt: "desc" },
      take: 60,
    });
    res.json(items.reverse());
  }),

  // Admin-only endpoints are mounted under /api/admin in routes; these handlers assume admin auth applied.
  create: asyncRoute(async (req: Request, res: Response) => {
    const schema = z.object({
      slug: z.string().regex(/^[a-z0-9-]+$/),
      title: z.string().min(3).max(120),
      venue: z.string().min(2).max(120),
      city: z.string().min(2).max(80),
      format: z.string().default("T20"),
      oversLimit: z.number().int().min(5).max(50).default(20),
      teamACode: z.string().length(2),
      teamBCode: z.string().length(2),
      tossWinnerCode: z.string().length(2).optional(),
      tossDecision: z.enum(["BAT", "BOWL"]).optional(),
    });
    const input = schema.parse(req.body);
    if (input.teamACode === input.teamBCode) throw new HttpError(400, "Teams must be different");
    const teamA = TEAMS.find((t) => t.code === input.teamACode);
    const teamB = TEAMS.find((t) => t.code === input.teamBCode);
    if (!teamA || !teamB) throw new HttpError(400, "Unknown team code");
    const battingFirst = input.tossWinnerCode
      ? input.tossDecision === "BAT"
        ? input.tossWinnerCode
        : input.tossWinnerCode === input.teamACode
          ? input.teamBCode
          : input.teamACode
      : null;
    const match = await prisma.match.create({
      data: {
        slug: input.slug,
        title: input.title,
        venue: input.venue,
        city: input.city,
        format: input.format,
        oversLimit: input.oversLimit,
        teamACode: teamA.code,
        teamAName: teamA.name,
        teamBCode: teamB.code,
        teamBName: teamB.name,
        squadA: teamA.players,
        squadB: teamB.players,
        tossWinnerCode: input.tossWinnerCode ?? null,
        tossDecision: input.tossDecision ?? null,
        battingFirst,
      },
    });
    res.status(201).json(match);
  }),

  step: asyncRoute(async (req: Request, res: Response) => {
    res.json(await stepMatch(req.params.id));
  }),

  simulatorStart: asyncRoute(async (req: Request, res: Response) => {
    const speed = req.body?.speedMs ? Number(req.body.speedMs) : undefined;
    res.json(await startSimulator(req.params.id, speed));
  }),

  simulatorStop: asyncRoute(async (req: Request, res: Response) => {
    res.json(await stopSimulator(req.params.id));
  }),

  simulatorSpeed: asyncRoute(async (req: Request, res: Response) => {
    const schema = z.object({ speedMs: z.number().int().min(100).max(10000) });
    res.json(await setSimulatorSpeed(req.params.id, schema.parse(req.body).speedMs));
  }),
};
