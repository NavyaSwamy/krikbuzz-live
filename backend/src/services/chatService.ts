import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/errors.js";
import { moderateChat } from "./aiService.js";
import { logActivity } from "./activityService.js";
import { broadcastChat } from "../ws/hub.js";
import { withKeyLock } from "../lib/lock.js";
import { z } from "zod";

export const chatSchema = z.object({
  matchId: z.string().min(1),
  body: z.string().trim().min(1).max(280),
});

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10_000;

/** Backend-enforced rate limit: max 5 messages per user per 10 seconds. */
async function enforceRateLimit(userId: string) {
  const since = new Date(Date.now() - RATE_WINDOW_MS);
  const recent = await prisma.chatMessage.count({
    where: { userId, createdAt: { gte: since } },
  });
  if (recent >= RATE_LIMIT) {
    throw new HttpError(429, "Slow down — you can send 5 messages every 10 seconds.");
  }
}

const USER_SELECT = { username: true, displayName: true, avatarUrl: true } as const;

export async function postChatMessage(userId: string, matchId: string, body: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) throw new HttpError(404, "Match not found");
  if (match.status === "SCHEDULED") throw new HttpError(409, "Chat opens when the match goes live");

  // Serialize per user so concurrent requests cannot bypass the rate limit.
  const { message, moderation } = await withKeyLock(`chat:${userId}`, async () => {
    await enforceRateLimit(userId);
    const moderation = await moderateChat(body);
    const message = await prisma.chatMessage.create({
      data: {
        matchId,
        userId,
        body: body.trim(),
        status: moderation.allowed ? "APPROVED" : "REJECTED",
        moderationSource: moderation.source,
        moderationReason: moderation.reason,
      },
      include: { user: { select: USER_SELECT } },
    });
    return { message, moderation };
  });

  logActivity({ userId, matchId, type: "chat_sent", meta: { approved: message.status === "APPROVED", source: moderation.source } });

  if (message.status === "APPROVED") {
    broadcastChat(matchId, {
      id: message.id,
      matchId,
      body: message.body,
      createdAt: message.createdAt,
      user: message.user,
    });
    return message;
  }

  // Blocked by moderation: persisted for audit, but never broadcast. 422 per contract.
  throw new HttpError(422, moderation.reason ?? "Message rejected by moderation");
}

export async function listChat(matchId: string, limit = 50, before?: string) {
  return prisma.chatMessage.findMany({
    where: {
      matchId,
      status: "APPROVED",
      ...(before ? { createdAt: { lt: new Date(before) } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: Math.min(100, limit),
    include: { user: { select: USER_SELECT } },
  });
}

export async function adminListChat(status?: "APPROVED" | "REJECTED", limit = 100) {
  return prisma.chatMessage.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    take: Math.min(200, limit),
    include: { user: { select: USER_SELECT }, match: { select: { title: true, slug: true } } },
  });
}
