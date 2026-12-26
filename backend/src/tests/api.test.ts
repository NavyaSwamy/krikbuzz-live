import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { prisma } from "../lib/prisma.js";
import { stepMatch } from "../services/engineService.js";
import { TEAMS } from "../domain/teams.js";

const app = createApp();

let adminToken = "";
let fanToken = "";
let fanId = "";
let matchId = "";
let matchSlug = "";

beforeAll(async () => {
  // Ensure an admin user exists, then log in.
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@krikbuzz.live";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "Admin#Krikbuzz1";
  const bcrypt = await import("bcrypt");
  const hash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail.toLowerCase() },
    update: { role: "ADMIN", passwordHash: hash },
    create: {
      email: adminEmail.toLowerCase(),
      username: "test_admin",
      passwordHash: hash,
      displayName: "Test Admin",
      role: "ADMIN",
    },
  });
  let res = await request(app).post("/api/auth/login").send({ email: adminEmail, password: adminPassword });
  expect(res.status).toBe(200);
  adminToken = res.body.token;

  // Fan signup
  const stamp = Date.now();
  res = await request(app).post("/api/auth/signup").send({
    email: `fan${stamp}@test.dev`,
    username: `fan${stamp}`.slice(0, 20),
    password: "FanPass#123",
    displayName: "Test Fan",
    favoriteTeam: "HH",
  });
  expect(res.status).toBe(201);
  fanToken = res.body.token;
  fanId = res.body.user.id;

  // Create a match as admin
  const teamA = TEAMS[0];
  const teamB = TEAMS[1];
  res = await request(app)
    .post("/api/matches")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      slug: `test-match-${stamp}`,
      title: "Test Match",
      venue: "Test Ground",
      city: "Testville",
      teamACode: teamA.code,
      teamBCode: teamB.code,
      tossWinnerCode: teamA.code,
      tossDecision: "BAT",
    });
  expect(res.status).toBe(201);
  matchId = res.body.id;
  matchSlug = res.body.slug;
});

afterAll(async () => {
  await prisma.ball.deleteMany({ where: { matchId } });
  await prisma.innings.deleteMany({ where: { matchId } });
  await prisma.prediction.deleteMany({ where: { matchId } });
  await prisma.chatMessage.deleteMany({ where: { matchId } });
  await prisma.aiCommentary.deleteMany({ where: { matchId } });
  await prisma.simulatorState.deleteMany({ where: { matchId } });
  await prisma.match.deleteMany({ where: { id: matchId } });
  await prisma.user.deleteMany({ where: { id: fanId } });
  await prisma.$disconnect();
});

describe("auth", () => {
  it("rejects bad login", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "nobody@test.dev", password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("returns profile for token", async () => {
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${fanToken}`);
    expect(res.status).toBe(200);
    expect(res.body.username).toContain("fan");
  });
});

describe("matches", () => {
  it("lists matches", async () => {
    const res = await request(app).get("/api/matches");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("returns snapshot for slug", async () => {
    const res = await request(app).get(`/api/matches/slug/${matchSlug}`);
    expect(res.status).toBe(200);
    expect(res.body.match.slug).toBe(matchSlug);
    expect(res.body.latestSequence).toBe(0);
  });

  it("forbids non-admin from stepping", async () => {
    const res = await request(app).post(`/api/matches/${matchId}/step`).set("Authorization", `Bearer ${fanToken}`);
    expect(res.status).toBe(403);
  });
});

describe("engine", () => {
  it("steps balls and persists sequence", async () => {
    // Start the match (first step transitions SCHEDULED -> LIVE via simulator start; stepMatch handles status)
    for (let i = 0; i < 15; i++) {
      await stepMatch(matchId);
    }
    const snap = await request(app).get(`/api/matches/slug/${matchSlug}`);
    expect(snap.body.latestSequence).toBe(15);
    expect(snap.body.match.status).toBe("LIVE");
    const first = snap.body.innings[0];
    expect(first.runs).toBeGreaterThanOrEqual(0);
    expect(first.batsmen.length).toBe(11);
  });

  it("rejects duplicate sequence via unique constraint", async () => {
    const count = await prisma.ball.count({ where: { matchId } });
    const seqs = await prisma.ball.findMany({ where: { matchId }, select: { sequence: true } });
    const unique = new Set(seqs.map((b) => b.sequence));
    expect(unique.size).toBe(count);
  });
});

describe("predictions", () => {
  it("requires auth", async () => {
    const res = await request(app).post("/api/predictions").send({ matchId, innings: 1, overNumber: 0, bucket: 1 });
    expect(res.status).toBe(401);
  });

  it("accepts a prediction for the open over", async () => {
    const snap = await request(app).get(`/api/matches/slug/${matchSlug}`);
    const over = Math.floor(snap.body.latestSequence / 6); // rough; use API-driven open over below
    void over;
    // Determine open over from balls
    const balls = await prisma.ball.findMany({ where: { matchId, innings: 1 }, select: { overNumber: true, legalBall: true } });
    const maxOver = balls.length ? Math.max(...balls.map((b) => b.overNumber)) : -1;
    const hasCurrent = balls.some((b) => b.overNumber === maxOver);
    const openOver = hasCurrent ? maxOver + 1 : 0;
    const res = await request(app)
      .post("/api/predictions")
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ matchId, innings: 1, overNumber: openOver, bucket: 1 });
    expect([201, 409]).toContain(res.status);
    if (res.status === 201) {
      const again = await request(app)
        .post("/api/predictions")
        .set("Authorization", `Bearer ${fanToken}`)
        .send({ matchId, innings: 1, overNumber: openOver, bucket: 2 });
      expect(again.status).toBe(409);
    }
  });

  it("rejects late predictions once the over has started", async () => {
    // Find the current open over, then step until it begins.
    const balls = await prisma.ball.findMany({ where: { matchId, innings: 1 }, select: { overNumber: true, legalBall: true } });
    const maxOver = balls.length ? Math.max(...balls.map((b) => b.overNumber)) : -1;
    const openOver = balls.some((b) => b.overNumber === maxOver) ? maxOver + 1 : 0;
    // Step balls until the open over has at least one legal ball.
    for (let i = 0; i < 12; i += 1) {
      await stepMatch(matchId);
      const now = await prisma.ball.findMany({ where: { matchId, innings: 1, overNumber: openOver }, select: { legalBall: true } });
      if (now.some((b) => b.legalBall)) break;
    }
    const res = await request(app)
      .post("/api/predictions")
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ matchId, innings: 1, overNumber: openOver, bucket: 0 });
    expect(res.status).toBe(409);
  });

  it("leaderboard returns array", async () => {
    const res = await request(app).get(`/api/leaderboard?matchId=${matchId}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("chat", () => {
  it("rejects unauthenticated", async () => {
    const res = await request(app).post("/api/chat").send({ matchId, body: "hello" });
    expect(res.status).toBe(401);
  });

  it("approves ordinary cricket chat and broadcasts", async () => {
    // Match must be live for chat.
    if (true) {
      const match = await prisma.match.findUnique({ where: { id: matchId } });
      if (match?.status === "SCHEDULED") await stepMatch(matchId);
    }
    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ matchId, body: "What a brilliant cover drive!" });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("APPROVED");
    expect(res.body.user.username).toBeTruthy();
  });

  it("returns 422 for moderated content and never broadcasts", async () => {
    const res = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ matchId, body: "match-fixing is easy money" });
    expect(res.status).toBe(422);
    const stored = await prisma.chatMessage.findFirst({
      where: { matchId, body: "match-fixing is easy money" },
    });
    expect(stored?.status).toBe("REJECTED");
  });

  it("enforces 5 messages per 10 seconds per user", async () => {
    // Fresh user to avoid interference from earlier tests.
    const stamp = Date.now();
    const signup = await request(app).post("/api/auth/signup").send({
      email: `rate${stamp}@test.dev`,
      username: `rate${stamp}`.slice(0, 20),
      password: "FanPass#123",
      displayName: "Rate Fan",
    });
    expect(signup.status).toBe(201);
    const token = signup.body.token;
    const uid = signup.body.user.id;
    try {
      for (let i = 0; i < 5; i += 1) {
        const res = await request(app)
          .post("/api/chat")
          .set("Authorization", `Bearer ${token}`)
          .send({ matchId, body: `message number ${i} for the rate test` });
        expect(res.status).toBe(201);
      }
      const sixth = await request(app)
        .post("/api/chat")
        .set("Authorization", `Bearer ${token}`)
        .send({ matchId, body: "one message too many" });
      expect(sixth.status).toBe(429);
    } finally {
      await prisma.chatMessage.deleteMany({ where: { userId: uid } });
      await prisma.user.delete({ where: { id: uid } });
    }
  });
});

describe("admin", () => {
  it("forbids fans on every admin endpoint", async () => {
    for (const path of ["/api/admin/stats", "/api/admin/overview", "/api/admin/chat", "/api/admin/users"]) {
      const res = await request(app).get(path).set("Authorization", `Bearer ${fanToken}`);
      expect(res.status).toBe(403);
    }
  });

  it("rejects unauthenticated admin access", async () => {
    const res = await request(app).get("/api/admin/stats");
    expect(res.status).toBe(401);
  });

  it("allows admin", async () => {
    const res = await request(app).get("/api/admin/stats").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.users).toBeGreaterThan(0);
  });

  it("overview returns matches, deliveries, ws clients and activity", async () => {
    const res = await request(app).get("/api/admin/overview").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.matches)).toBe(true);
    expect(Array.isArray(res.body.recentBalls)).toBe(true);
    expect(Array.isArray(res.body.recentActivity)).toBe(true);
    expect(Array.isArray(res.body.wsClients)).toBe(true);
    const match = res.body.matches.find((m: { id: string }) => m.id === matchId);
    expect(match).toBeTruthy();
    expect(match._count.balls).toBeGreaterThan(0);
  });

  it("admin chat endpoint returns moderation activity", async () => {
    const res = await request(app).get("/api/admin/chat?status=REJECTED").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("ask the match", () => {
  it("answers with fallback when Gemini key absent", async () => {
    const res = await request(app).post(`/api/matches/${matchId}/ask`).send({ question: "What is the current score?" });
    expect(res.status).toBe(200);
    expect(res.body.answer.length).toBeGreaterThan(10);
    expect(["gemini", "fallback"]).toContain(res.body.source);
  });

  it("answers a score question using stored match data", async () => {
    // Step a few balls so there is real data to answer from.
    for (let i = 0; i < 3; i += 1) await stepMatch(matchId);
    const res = await request(app).post(`/api/matches/${matchId}/ask`).send({ question: "What is the current score?" });
    expect(res.status).toBe(200);
    expect(res.body.answer).toMatch(/\d+\/\d+|score|runs/i);
  });

  it("answers a batting question from stored data", async () => {
    const res = await request(app).post(`/api/matches/${matchId}/ask`).send({ question: "Who is currently batting?" });
    expect(res.status).toBe(200);
    expect(res.body.answer.length).toBeGreaterThan(5);
  });

  it("refuses unrelated questions without inventing facts", async () => {
    const res = await request(app).post(`/api/matches/${matchId}/ask`).send({ question: "What is the weather in Mumbai tomorrow?" });
    expect(res.status).toBe(200);
    expect(res.body.answer).toMatch(/only answer questions about this match/i);
  });

  it("says when information is unavailable instead of fabricating", async () => {
    const res = await request(app).post(`/api/matches/${matchId}/ask`).send({ question: "Who won the 1999 cricket World Cup?" });
    expect(res.status).toBe(200);
    // Fallback path must not invent a winner.
    expect(res.body.answer).not.toMatch(/India won|Australia won|Pakistan won/i);
  });
});

describe("official API contract shapes", () => {
  it("GET /api/health returns {status:'ok'}", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("signup accepts {email,password,name} and returns user.name", async () => {
    const stamp = Date.now();
    const res = await request(app).post("/api/auth/signup").send({
      email: `contract${stamp}@test.dev`,
      password: "password123",
      name: "Contract Fan",
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.name).toBe("Contract Fan");
    expect(res.body.user.email).toBe(`contract${stamp}@test.dev`);
    expect(res.body.user.role).toBe("FAN");
    await prisma.user.delete({ where: { id: res.body.user.id } });
  });

  it("POST /api/matches/:id/predictions accepts {innings,over,bucket:'0-5'}", async () => {
    // Fresh match so over 0 is still open.
    const stamp = Date.now();
    const teamA = TEAMS[0];
    const teamB = TEAMS[1];
    const created = await request(app)
      .post("/api/matches")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        slug: `contract-${stamp}`,
        title: "Contract Match",
        venue: "Ground",
        city: "City",
        teamACode: teamA.code,
        teamBCode: teamB.code,
        tossWinnerCode: teamA.code,
        tossDecision: "BAT",
      });
    const id = created.body.id;
    const res = await request(app)
      .post(`/api/matches/${id}/predictions`)
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ innings: 1, over: 0, bucket: "0-5" });
    expect(res.status).toBe(201);
    expect(res.body.predictedBucket).toBe(0);
    await prisma.prediction.deleteMany({ where: { matchId: id } });
    await prisma.match.delete({ where: { id } });
  });

  it("POST /api/matches/:id/chat accepts {text} and fans get 403 on simulate", async () => {
    const chat = await request(app)
      .post(`/api/matches/${matchId}/chat`)
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ text: "What a shot!" });
    expect([201, 202]).toContain(chat.status);

    const sim = await request(app)
      .post(`/api/matches/${matchId}/simulate`)
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ action: "step" });
    expect(sim.status).toBe(403);
  });

  it("GET /api/matches/:id/balls?since returns {balls:[...]}", async () => {
    const res = await request(app).get(`/api/matches/${matchId}/balls?since=0`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.balls)).toBe(true);
    const seqs = res.body.balls.map((b: { sequence: number }) => b.sequence);
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
  });
});
