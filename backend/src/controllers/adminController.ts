import type { Request, Response } from "express";
import { asyncRoute } from "../lib/asyncRoute.js";
import { adminListChat } from "../services/chatService.js";
import { prisma } from "../lib/prisma.js";
import { roomSize } from "../ws/hub.js";

export const adminController = {
  stats: asyncRoute(async (_req: Request, res: Response) => {
    const [users, matches, balls, predictions, messages] = await Promise.all([
      prisma.user.count(),
      prisma.match.count(),
      prisma.ball.count(),
      prisma.prediction.count(),
      prisma.chatMessage.count(),
    ]);
    const liveMatches = await prisma.match.findMany({
      where: { status: { in: ["LIVE", "INNINGS_BREAK"] } },
      select: { id: true, title: true, status: true, slug: true },
    });
    res.json({ users, matches, balls, predictions, messages, liveMatches });
  }),

  chat: asyncRoute(async (req: Request, res: Response) => {
    const status = req.query.status === "REJECTED" ? "REJECTED" : req.query.status === "APPROVED" ? "APPROVED" : undefined;
    res.json(await adminListChat(status));
  }),

  /** Live ops overview: match status, deliveries, WS clients, recent events, user activity. */
  overview: asyncRoute(async (_req: Request, res: Response) => {
    const [matches, recentBalls, recentActivity] = await Promise.all([
      prisma.match.findMany({
        orderBy: { updatedAt: "desc" },
        take: 20,
        select: {
          id: true, slug: true, title: true, status: true, teamAName: true, teamBName: true,
          currentInnings: true, target: true, resultText: true, updatedAt: true,
          _count: { select: { balls: true } },
        },
      }),
      prisma.ball.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          sequence: true, matchId: true, innings: true, overNumber: true, ballInOver: true,
          batsman: true, bowler: true, totalRuns: true, wicket: true, createdAt: true,
          match: { select: { slug: true, title: true } },
        },
      }),
      prisma.userActivity.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, type: true, createdAt: true, user: { select: { username: true, displayName: true } }, match: { select: { slug: true, title: true } } },
      }),
    ]);
    const wsClients = matches
      .filter((m) => m.status === "LIVE" || m.status === "INNINGS_BREAK")
      .map((m) => ({ matchId: m.id, slug: m.slug, title: m.title, clients: roomSize(m.id) }));
    res.json({ matches, recentBalls, recentActivity, wsClients });
  }),

  users: asyncRoute(async (_req: Request, res: Response) => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, email: true, username: true, displayName: true, role: true, favoriteTeam: true, createdAt: true },
    });
    res.json(users);
  }),
};
