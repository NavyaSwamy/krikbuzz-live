import { prisma } from "../lib/prisma.js";

export type ActivityType =
  | "signup"
  | "login"
  | "prediction_created"
  | "prediction_settled"
  | "chat_sent"
  | "chat_moderated"
  | "ask_match"
  | "match_viewed"
  | "simulate";

/** Fire-and-forget activity logging. Never throws into request paths. */
export function logActivity(input: {
  userId?: string | null;
  matchId?: string | null;
  type: ActivityType;
  meta?: Record<string, unknown>;
}) {
  void prisma.userActivity
    .create({
      data: {
        userId: input.userId ?? null,
        matchId: input.matchId ?? null,
        type: input.type,
        meta: input.meta ? (input.meta as object) : undefined,
      },
    })
    .catch((error) => console.warn("[activity] log failed:", error instanceof Error ? error.message : error));
}
