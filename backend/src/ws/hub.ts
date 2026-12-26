import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage } from "http";
import { readToken } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";
import { matchSnapshot, toRecordedBall } from "../services/matchService.js";
import { publishEvent, subscribeMatch } from "./bus.js";

/**
 * Per-match fan rooms over native WebSocket (`ws`).
 *
 * Endpoint:  /ws?matchId=<id>&since=<seq>&token=<jwt>
 *
 * Wire protocol (JSON):
 *   { "type": "snapshot", "data": {...} }                 — sent once on connect
 *   { "type": "ball",     "seq": <int>, "data": {ball} } — one per delivery, seq strictly increasing
 *   { "type": "state" | "chat" | "ai" | "pong" | "error", "data": {...} }
 *
 * Race-free replay-to-live handoff:
 *   1. Client joins the room in "replaying" mode — live ball events are buffered, not sent.
 *   2. All balls with sequence > `since` are read from the DB (they are always persisted
 *      before broadcast, so the DB is the source of truth).
 *   3. Buffered live events with seq > high-water mark are flushed in order.
 *   4. Normal live delivery resumes. No gaps, no duplicates.
 */
interface Client {
  ws: WebSocket;
  matchId: string;
  userId: string | null;
  /** Highest ball sequence delivered to this client. */
  lastSequence: number;
  /** True while the initial replay is in flight; live balls are buffered. */
  replaying: boolean;
  /** Live ball events buffered during replay: [seq, payload]. */
  buffer: { seq: number; payload: string }[];
  isAlive: boolean;
}

const rooms = new Map<string, Set<Client>>();
let wss: WebSocketServer | null = null;
let heartbeat: ReturnType<typeof setInterval> | null = null;

const HEARTBEAT_MS = 30_000;

function send(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
}

function deliver(client: Client, type: string, data: unknown, seq?: number) {
  send(client.ws, seq != null ? { type, seq, data } : { type, data });
}

/** Route a room event to every client, buffering ball events for clients mid-replay. */
function dispatch(matchId: string, type: string, data: unknown, seq?: number) {
  const room = rooms.get(matchId);
  if (!room) return;
  for (const client of room) {
    if (client.ws.readyState !== WebSocket.OPEN) continue;
    if (type === "ball" && client.replaying && seq != null) {
      client.buffer.push({ seq, payload: JSON.stringify({ type, seq, data }) });
      continue;
    }
    deliver(client, type, data, seq);
    if (type === "ball" && seq != null) client.lastSequence = Math.max(client.lastSequence, seq);
  }
}

export function broadcast(matchId: string, event: string, data: unknown, seq?: number) {
  publishEvent(matchId, event, data, seq);
}

async function sendSnapshot(client: Client) {
  const match = await prisma.match.findUnique({ where: { id: client.matchId } });
  if (!match) return;
  const snapshot = await matchSnapshot(match);
  deliver(client, "snapshot", snapshot);
}

/**
 * Replay every ball after `since`, then flush buffered live events beyond the
 * high-water mark. Guarantees ordered, duplicate-free delivery.
 */
async function replayThenFlush(client: Client) {
  const balls = await prisma.ball.findMany({
    where: { matchId: client.matchId, sequence: { gt: client.lastSequence } },
    orderBy: { sequence: "asc" },
  });

  let highWater = client.lastSequence;
  for (const ball of balls) {
    if (client.ws.readyState !== WebSocket.OPEN) return;
    deliver(client, "ball", { ball: toRecordedBall(ball) }, ball.sequence);
    highWater = ball.sequence;
    client.lastSequence = ball.sequence;
  }

  // Flush live events that arrived during the DB read, in sequence order,
  // dropping anything at or below the high-water mark (already replayed).
  client.buffer.sort((a, b) => a.seq - b.seq);
  for (const item of client.buffer) {
    if (item.seq > highWater && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(item.payload);
      client.lastSequence = Math.max(client.lastSequence, item.seq);
      highWater = item.seq;
    }
  }
  client.buffer = [];
  client.replaying = false;
}

function startHeartbeat() {
  if (heartbeat) return;
  heartbeat = setInterval(() => {
    for (const room of rooms.values()) {
      for (const client of room) {
        if (!client.isAlive) {
          client.ws.terminate();
          continue;
        }
        client.isAlive = false;
        client.ws.ping();
      }
    }
  }, HEARTBEAT_MS);
  heartbeat.unref?.();
}

export function attachWebSocket(server: import("http").Server) {
  wss = new WebSocketServer({ server, path: "/ws" });
  startHeartbeat();

  // Single subscription per match room fans out to local clients.
  // (With Redis Pub/Sub this becomes one subscription per instance.)
  const subscribed = new Set<string>();
  const ensureSubscription = (matchId: string) => {
    if (subscribed.has(matchId)) return;
    subscribed.add(matchId);
    subscribeMatch(matchId, (msg) => dispatch(msg.matchId, msg.type, msg.data, msg.seq));
  };

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const matchId = url.searchParams.get("matchId");
    const sinceParam = url.searchParams.get("since");
    const token = url.searchParams.get("token");
    if (!matchId) {
      send(ws, { type: "error", data: { message: "matchId query param is required" } });
      ws.close();
      return;
    }

    let userId: string | null = null;
    if (token) {
      try {
        userId = readToken(token).sub;
      } catch {
        send(ws, { type: "error", data: { message: "Invalid token" } });
      }
    }

    const since = Math.max(0, Math.floor(Number(sinceParam ?? 0)) || 0);
    const client: Client = {
      ws,
      matchId,
      userId,
      lastSequence: since,
      replaying: true,
      buffer: [],
      isAlive: true,
    };

    let room = rooms.get(matchId);
    if (!room) {
      room = new Set();
      rooms.set(matchId, room);
      ensureSubscription(matchId);
    }
    room.add(client);

    ws.on("pong", () => {
      client.isAlive = true;
    });

    // Snapshot first (authoritative state), then race-free replay + flush.
    sendSnapshot(client)
      .then(() => replayThenFlush(client))
      .catch((error) => {
        client.replaying = false;
        send(ws, { type: "error", data: { message: error instanceof Error ? error.message : "Replay failed" } });
      });

    ws.on("message", (raw) => {
      let msg: { type?: string; lastSequence?: number };
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (msg.type === "ping") {
        send(ws, { type: "pong", data: { serverTime: Date.now() } });
        return;
      }
      if (msg.type === "resume" && typeof msg.lastSequence === "number") {
        // Resume path: re-run the race-free replay from the client's last seen seq.
        client.lastSequence = Math.max(0, Math.floor(msg.lastSequence));
        client.replaying = true;
        client.buffer = [];
        replayThenFlush(client).catch(() => {
          client.replaying = false;
        });
      }
    });

    const cleanup = () => {
      room?.delete(client);
      if (room && room.size === 0) rooms.delete(matchId);
    };
    ws.on("close", cleanup);
    ws.on("error", cleanup);
  });
}

export async function broadcastChat(matchId: string, message: unknown) {
  broadcast(matchId, "chat", message);
}

export async function broadcastAi(matchId: string, payload: unknown) {
  broadcast(matchId, "ai", payload);
}

export function closeWebSocket() {
  wss?.close();
  if (heartbeat) clearInterval(heartbeat);
  heartbeat = null;
}

export function roomSize(matchId: string): number {
  return rooms.get(matchId)?.size ?? 0;
}
