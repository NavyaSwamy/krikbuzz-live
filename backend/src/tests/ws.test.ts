import { afterAll, beforeAll, describe, expect, it } from "vitest";
import http from "http";
import { WebSocket } from "ws";
import { createApp } from "../app.js";
import { attachWebSocket, closeWebSocket, roomSize } from "../ws/hub.js";
import { prisma } from "../lib/prisma.js";
import { stepMatch } from "../services/engineService.js";
import { TEAMS } from "../domain/teams.js";

let server: http.Server;
let port: number;
let matchId: string;

interface WireMessage {
  type: string;
  seq?: number;
  data: any;
}

function connect(since = 0): WebSocket {
  return new WebSocket(`ws://localhost:${port}/ws?matchId=${matchId}&since=${since}`);
}

function nextMessage(ws: WebSocket, type: string, timeoutMs = 10000): Promise<any> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout waiting for ${type}`)), timeoutMs);
    const handler = (raw: WebSocket.RawData) => {
      const msg = JSON.parse(raw.toString()) as WireMessage;
      if (msg.type === type) {
        clearTimeout(timer);
        ws.off("message", handler);
        resolve(msg);
      }
    };
    ws.on("message", handler);
  });
}

/** Collect ball sequences until `count` balls or timeout. */
function collectBalls(ws: WebSocket, count: number, timeoutMs = 10000): Promise<number[]> {
  return new Promise((resolve, reject) => {
    const seqs: number[] = [];
    const timer = setTimeout(() => reject(new Error(`timeout; saw ${seqs}`)), timeoutMs);
    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString()) as WireMessage;
      if (msg.type === "ball" && msg.seq != null) {
        seqs.push(msg.seq);
        if (seqs.length >= count) {
          clearTimeout(timer);
          resolve([...seqs]);
        }
      }
    });
  });
}

beforeAll(async () => {
  const app = createApp();
  server = http.createServer(app);
  attachWebSocket(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  port = (server.address() as { port: number }).port;

  const stamp = Date.now();
  const teamA = TEAMS[2];
  const teamB = TEAMS[3];
  const match = await prisma.match.create({
    data: {
      slug: `ws-test-${stamp}`,
      title: "WS Test",
      venue: "Ground",
      city: "City",
      teamACode: teamA.code,
      teamAName: teamA.name,
      teamBCode: teamB.code,
      teamBName: teamB.name,
      squadA: teamA.players,
      squadB: teamB.players,
      battingFirst: teamA.code,
    },
  });
  matchId = match.id;
});

afterAll(async () => {
  await prisma.ball.deleteMany({ where: { matchId } });
  await prisma.innings.deleteMany({ where: { matchId } });
  await prisma.match.deleteMany({ where: { id: matchId } });
  closeWebSocket();
  server.close();
  await prisma.$disconnect();
});

describe("websocket protocol", () => {
  it("sends snapshot on connect", async () => {
    const ws = connect();
    const snap = await nextMessage(ws, "snapshot");
    expect(snap.data.match.id).toBe(matchId);
    ws.close();
  });

  it("broadcasts ball events with increasing seq", async () => {
    const ws = connect();
    await nextMessage(ws, "snapshot");
    const ballPromise = nextMessage(ws, "ball");
    await stepMatch(matchId);
    const msg = await ballPromise;
    expect(typeof msg.seq).toBe("number");
    expect(msg.seq).toBe(1);
    expect(msg.data.ball.totalRuns).toBeGreaterThanOrEqual(0);
    ws.close();
  });

  it("replays missed balls after since on connect", async () => {
    await stepMatch(matchId);
    await stepMatch(matchId);
    await stepMatch(matchId);

    const ws = connect(1); // since=1 → expect seqs 2,3,4
    await nextMessage(ws, "snapshot");
    const seqs = await collectBalls(ws, 3);
    expect(seqs).toEqual([2, 3, 4]);
    ws.close();
  });

  it("delivers events in sequence order with no duplicates", async () => {
    // Step 5 balls so replay has enough events regardless of prior tests.
    for (let i = 0; i < 5; i += 1) await stepMatch(matchId);
    const ws = connect();
    await nextMessage(ws, "snapshot");
    const seqs = await collectBalls(ws, 5);
    for (let i = 1; i < seqs.length; i += 1) {
      expect(seqs[i]).toBeGreaterThan(seqs[i - 1]);
    }
    expect(new Set(seqs).size).toBe(seqs.length);
    ws.close();
  });

  it("reconnects and replays only missed balls", async () => {
    const ws1 = connect();
    await nextMessage(ws1, "snapshot");
    // Receive one live ball.
    const first = nextMessage(ws1, "ball");
    await stepMatch(matchId);
    const firstMsg = await first;
    const seenSeq = firstMsg.seq as number;
    ws1.close();
    await new Promise((r) => setTimeout(r, 100));

    // Step two more balls while disconnected.
    await stepMatch(matchId);
    await stepMatch(matchId);

    // Reconnect with since=seenSeq → should receive exactly the two missed balls.
    const ws2 = connect(seenSeq);
    await nextMessage(ws2, "snapshot");
    const seqs = await collectBalls(ws2, 2);
    expect(seqs).toEqual([seenSeq + 1, seenSeq + 2]);
    ws2.close();
  });

  it("supports 50 simultaneous clients", async () => {
    // Connect with since=<current max> so no replay is in flight — every client
    // must receive the next live ball with the same seq.
    const max = await prisma.ball.aggregate({ where: { matchId }, _max: { sequence: true } });
    const since = max._max.sequence ?? 0;
    const clients: WebSocket[] = [];
    const ready: Promise<void>[] = [];
    for (let i = 0; i < 50; i += 1) {
      const ws = connect(since);
      clients.push(ws);
      ready.push(nextMessage(ws, "snapshot").then(() => undefined));
    }
    await Promise.all(ready);
    expect(roomSize(matchId)).toBeGreaterThanOrEqual(50);

    const t0 = Date.now();
    const ballPromises = clients.map((ws) =>
      nextMessage(ws, "ball").then((m) => ({ m, at: Date.now() - t0 })),
    );
    await stepMatch(matchId);
    const results = await Promise.all(ballPromises);
    const seqs = results.map((r) => r.m.seq);
    expect(new Set(seqs).size).toBe(1);
    expect(seqs[0]).toBe(since + 1);

    // Contract: every client receives every ball within 1 second.
    const maxLatency = Math.max(...results.map((r) => r.at));
    console.log(`[ws-perf] 50 clients — max delivery latency ${maxLatency}ms`);
    expect(maxLatency).toBeLessThan(1000);

    for (const ws of clients) ws.close();
    // Wait for close events to propagate (poll up to 3s).
    for (let i = 0; i < 30 && roomSize(matchId) > 0; i += 1) {
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(roomSize(matchId)).toBe(0);
  }, 30000);

  it("answers application-level ping with pong", async () => {
    const ws = connect();
    await nextMessage(ws, "snapshot");
    const pong = nextMessage(ws, "pong");
    ws.send(JSON.stringify({ type: "ping" }));
    await pong;
    ws.close();
  });
});
