import type { Request, Response } from "express";
import { asyncRoute } from "../lib/asyncRoute.js";
import { HttpError } from "../lib/errors.js";
import { chatSchema, listChat, postChatMessage } from "../services/chatService.js";
import { askMatch } from "../services/aiService.js";
import { createPrediction, leaderboard, matchPredictions, myPredictions, predictionSchema } from "../services/predictionService.js";
import { getMatchByIdOrSlugOrThrow } from "../services/matchService.js";
import { prisma } from "../lib/prisma.js";
import { z } from "zod";

function requireUser(req: Request) {
  if (!req.auth) throw new HttpError(401, "Sign in to continue");
  return req.auth.userId;
}

export const engagementController = {
  // ---- Predictions ----
  predict: asyncRoute(async (req: Request, res: Response) => {
    const userId = requireUser(req);
    const input = predictionSchema.parse(req.body);
    res.status(201).json(await createPrediction(userId, input));
  }),

  myPredictions: asyncRoute(async (req: Request, res: Response) => {
    const userId = requireUser(req);
    res.json(await myPredictions(userId, req.query.matchId as string | undefined));
  }),

  matchPredictions: asyncRoute(async (req: Request, res: Response) => {
    res.json(await matchPredictions(req.params.id));
  }),

  leaderboard: asyncRoute(async (req: Request, res: Response) => {
    res.json(await leaderboard(req.query.matchId as string | undefined));
  }),

  // ---- Chat ----
  sendChat: asyncRoute(async (req: Request, res: Response) => {
    const userId = requireUser(req);
    const input = chatSchema.parse(req.body);
    const message = await postChatMessage(userId, input.matchId, input.body);
    res.status(message.status === "APPROVED" ? 201 : 202).json(message);
  }),

  chat: asyncRoute(async (req: Request, res: Response) => {
    const match = await prisma.match.findUnique({ where: { id: req.params.id } });
    if (!match) throw new HttpError(404, "Match not found");
    const before = typeof req.query.before === "string" ? req.query.before : undefined;
    res.json(await listChat(match.id, Number(req.query.limit ?? 50), before));
  }),

  // ---- Contract: POST /api/matches/:id/predictions ----
  predictForMatch: asyncRoute(async (req: Request, res: Response) => {
    const userId = requireUser(req);
    const match = await getMatchByIdOrSlugOrThrow(req.params.id);
    const body = predictionSchema.parse({ ...req.body, matchId: match.id });
    res.status(201).json(await createPrediction(userId, body));
  }),

  // ---- Contract: GET /api/matches/:id/leaderboard ----
  matchLeaderboard: asyncRoute(async (req: Request, res: Response) => {
    const match = await getMatchByIdOrSlugOrThrow(req.params.id);
    res.json(await leaderboard(match.id));
  }),

  // ---- Contract: POST /api/matches/:id/chat ----
  sendChatForMatch: asyncRoute(async (req: Request, res: Response) => {
    const userId = requireUser(req);
    const match = await getMatchByIdOrSlugOrThrow(req.params.id);
    const body = z
      .object({ body: z.string().trim().min(1).max(280).optional(), text: z.string().trim().min(1).max(280).optional() })
      .transform((v) => ({ body: (v.body ?? v.text) as string }))
      .refine((v) => !!v.body, { message: "text is required" })
      .parse(req.body);
    const message = await postChatMessage(userId, match.id, body.body);
    res.status(message.status === "APPROVED" ? 201 : 202).json(message);
  }),

  // ---- Ask the Match ----
  ask: asyncRoute(async (req: Request, res: Response) => {
    const schema = z.object({ question: z.string().trim().min(3).max(500) });
    const { question } = schema.parse(req.body);
    res.json(await askMatch(req.params.id, question, req.auth?.userId));
  }),

  aiCommentary: asyncRoute(async (req: Request, res: Response) => {
    const match = await prisma.match.findUnique({ where: { id: req.params.id } });
    if (!match) throw new HttpError(404, "Match not found");
    const items = await prisma.aiCommentary.findMany({
      where: { matchId: match.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    res.json(items.reverse());
  }),
};
