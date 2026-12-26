import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "../src/lib/prisma.js";
import { TEAMS } from "../src/domain/teams.js";
import { config } from "../src/config.js";
import { minimumOpenOver } from "../src/domain/scoring.js";

async function main() {
  // Admin user
  const adminHash = await bcrypt.hash(config.adminPassword, 10);
  await prisma.user.upsert({
    where: { email: config.adminEmail.toLowerCase() },
    update: { role: "ADMIN" },
    create: {
      email: config.adminEmail.toLowerCase(),
      username: "krikbuzz_admin",
      passwordHash: adminHash,
      displayName: "Krikbuzz Admin",
      role: "ADMIN",
    },
  });

  // Demo fan users for leaderboard/testing
  for (const fan of [
    { email: "fan@krikbuzz.live", username: "superfan", displayName: "Super Fan", favoriteTeam: "HH" },
    { email: "critic@krikbuzz.live", username: "armchair_expert", displayName: "Armchair Expert", favoriteTeam: "MT" },
  ]) {
    const hash = await bcrypt.hash("Fan#Password1", 10);
    await prisma.user.upsert({
      where: { email: fan.email },
      update: {},
      create: { ...fan, passwordHash: hash },
    });
  }

  // Scheduled/showcase matches between franchise teams
  const fixtures = [
    { slug: "demo", id: "demo", title: "Demo Match — Hyderabad Hawks vs Mumbai Tide", venue: "Krikbuzz Arena", city: "Mumbai", teamA: "HH", teamB: "MT", tossWinner: "HH", decision: "BAT" as const },
    { slug: "hh-vs-mt-el-clasico", title: "Hyderabad Hawks vs Mumbai Tide — El Clásico", venue: "Rajiv Gandhi Arena", city: "Hyderabad", teamA: "HH", teamB: "MT", tossWinner: "HH", decision: "BAT" as const },
    { slug: "bb-vs-cc-river-rivals", title: "Bengaluru Blaze vs Chennai Crown — River Rivals", venue: "Chinnaswamy Ground", city: "Bengaluru", teamA: "BB", teamB: "CC", tossWinner: "CC", decision: "BOWL" as const },
    { slug: "dr-vs-kc-capital-clash", title: "Delhi Ridge vs Kolkata Current — Capital Clash", venue: "Arun Jaitley Stadium", city: "Delhi", teamA: "DR", teamB: "KC", tossWinner: "DR", decision: "BAT" as const },
    { slug: "jj-vs-pp-desert-duel", title: "Jaipur Jets vs Punjab Pride — Desert Duel", venue: "Sawai Mansingh Stadium", city: "Jaipur", teamA: "JJ", teamB: "PP", tossWinner: "PP", decision: "BOWL" as const },
  ];

  for (const f of fixtures) {
    const teamA = TEAMS.find((t) => t.code === f.teamA)!;
    const teamB = TEAMS.find((t) => t.code === f.teamB)!;
    const battingFirst = f.decision === "BAT" ? f.tossWinner : f.tossWinner === f.teamA ? f.teamB : f.teamA;
    await prisma.match.upsert({
      where: { slug: f.slug },
      update: {},
      create: {
        id: (f as { id?: string }).id,
        slug: f.slug,
        title: f.title,
        venue: f.venue,
        city: f.city,
        format: "T20",
        oversLimit: 20,
        teamACode: teamA.code,
        teamAName: teamA.name,
        teamBCode: teamB.code,
        teamBName: teamB.name,
        squadA: teamA.players,
        squadB: teamB.players,
        tossWinnerCode: f.tossWinner,
        tossDecision: f.decision,
        battingFirst,
      },
    });
  }
// Demo predictions on the showcase match's current open over, so the
  // leaderboard populates as soon as the simulator completes that over.
  const demo = await prisma.match.findUnique({ where: { slug: "demo" } });
  if (demo && demo.status !== "COMPLETED") {
    const inn = demo.currentInnings || 1;
    const balls = await prisma.ball.findMany({
      where: { matchId: demo.id, innings: inn },
      select: { overNumber: true, legalBall: true },
    });
    const openOver = minimumOpenOver(balls, demo.oversLimit);
    if (openOver != null) {
      const fans = await prisma.user.findMany({ where: { role: "FAN" }, select: { id: true }, take: 4 });
      const buckets = [0, 1, 2, 1];
      for (let i = 0; i < fans.length; i += 1) {
        const exists = await prisma.prediction.findFirst({
          where: { userId: fans[i].id, matchId: demo.id, innings: inn, overNumber: openOver },
        });
        if (exists) continue;
        await prisma.prediction.create({
          data: {
            userId: fans[i].id,
            matchId: demo.id,
            innings: inn,
            overNumber: openOver,
            predictedRuns: buckets[i % buckets.length],
            predictedBucket: buckets[i % buckets.length],
          },
        });
      }
      console.log(`[seed] demo predictions placed for innings ${inn} over ${openOver}`);
    }
  }

  
  console.log("[seed] done — admin:", config.adminEmail, "| fixtures:", fixtures.length);
}

main()
  .catch((error) => {
    console.error("[seed] failed:", error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
