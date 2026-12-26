import { describe, expect, it } from "vitest";
import { applyDelivery, initialState, oversText, planNext, replay, runRate } from "./engine.js";
import { rngFor } from "./rng.js";
import { buildInnings } from "./scorecard.js";
import { bucketFor, minimumOpenOver, pointsFor, pointsForBucket } from "./scoring.js";
import { fallbackModerate } from "./moderation.js";
import type { EngineMatch, NewBall, RecordedBall } from "./types.js";
import { TEAMS } from "./teams.js";

const hawks = TEAMS[0];
const tide = TEAMS[1];

function match(overrides: Partial<EngineMatch> = {}): EngineMatch {
  return {
    teamACode: hawks.code,
    teamAName: hawks.name,
    teamBCode: tide.code,
    teamBName: tide.name,
    squadA: hawks.players,
    squadB: tide.players,
    battingFirst: hawks.code,
    oversLimit: 5,
    currentInnings: 1,
    target: null,
    status: "LIVE",
    resultText: null,
    ...overrides,
  };
}

function baseBall(overrides: Partial<NewBall> = {}): NewBall {
  return {
    innings: 1,
    overNumber: 0,
    ballInOver: 1,
    legalBall: true,
    batsman: hawks.players[0],
    nonStriker: hawks.players[1],
    bowler: tide.players[10],
    runsOffBat: 0,
    extras: 0,
    extraType: "NONE",
    totalRuns: 0,
    wicket: false,
    dismissal: "NONE",
    dismissedPlayer: null,
    commentary: "dot",
    ...overrides,
  };
}

describe("laws of the simulated over", () => {
  it("rotates the strike on a single and not on two", () => {
    const state = initialState(hawks.players);
    applyDelivery(state, baseBall({ runsOffBat: 1, totalRuns: 1 }));
    expect(state.striker).toBe(hawks.players[1]);
    applyDelivery(state, baseBall({ runsOffBat: 2, totalRuns: 2, ballInOver: 2 }));
    expect(state.striker).toBe(hawks.players[1]);
    expect(state.legalBalls).toBe(2);
    expect(state.runs).toBe(3);
  });

  it("does not count a wide as a legal ball", () => {
    const state = initialState(hawks.players);
    applyDelivery(state, baseBall({ legalBall: false, extraType: "WIDE", extras: 1, totalRuns: 1 }));
    expect(state.legalBalls).toBe(0);
    expect(state.runs).toBe(1);
    expect(state.striker).toBe(hawks.players[0]);
  });

  it("changes the strike again at the end of the over", () => {
    const state = initialState(hawks.players);
    for (let ball = 0; ball < 6; ball += 1) {
      applyDelivery(state, baseBall({ ballInOver: ball + 1 }));
    }
    expect(state.legalBalls).toBe(6);
    expect(state.striker).toBe(hawks.players[1]);
  });

  it("ends the innings after the tenth wicket", () => {
    const state = initialState(hawks.players);
    for (let wicket = 0; wicket < 10; wicket += 1) {
      const dismissed = wicket === 0 ? hawks.players[0] : state.striker;
      applyDelivery(
        state,
        baseBall({
          wicket: true,
          dismissal: "BOWLED",
          dismissedPlayer: dismissed,
          batsman: state.striker,
          nonStriker: state.nonStriker,
          ballInOver: (wicket % 6) + 1,
        }),
      );
    }
    expect(state.wickets).toBe(10);
    expect(state.out.size).toBe(10);
  });
});

describe("match planner", () => {
  it("plays a complete short match and keeps the scorecard equal to the balls", () => {
    let live = match();
    const balls: RecordedBall[] = [];
    let ended = false;
    for (let step = 0; step < 180 && !ended; step += 1) {
      const plan = planNext(live, balls, rngFor(42, balls.length + 1));
      if (plan.kind === "delivery") {
        const recorded = { ...plan.ball, sequence: balls.length + 1 };
        balls.push(recorded);
        const replayed = replay(hawks.players, balls.filter((ball) => ball.innings === 1));
        expect(replayed.runs).toBe(balls.filter((ball) => ball.innings === 1).reduce((sum, ball) => sum + ball.totalRuns, 0));
      } else if (plan.kind === "innings_break") {
        live = { ...live, currentInnings: 2, target: plan.target };
      } else {
        ended = true;
        live = { ...live, status: "COMPLETED", resultText: plan.resultText };
      }
    }
    expect(ended).toBe(true);
    expect(live.resultText).toBeTruthy();
    const first = buildInnings(live, 1, balls);
    const second = buildInnings({ ...live, currentInnings: 2 }, 2, balls);
    expect(first.runs).toBe(balls.filter((ball) => ball.innings === 1).reduce((sum, ball) => sum + ball.totalRuns, 0));
    expect(second.runs).toBe(balls.filter((ball) => ball.innings === 2).reduce((sum, ball) => sum + ball.totalRuns, 0));
    expect(new Set(balls.map((ball) => ball.sequence)).size).toBe(balls.length);
    expect(first.batsmen.reduce((sum, batter) => sum + batter.runs, 0)).toBe(first.runs - first.extras);
  });
});

describe("score calculation with delivery combinations", () => {
  it("counts wides and no-balls as extras without consuming legal deliveries", () => {
    const state = initialState(hawks.players);
    const balls: NewBall[] = [
      baseBall({ legalBall: false, extraType: "WIDE", extras: 1, totalRuns: 1 }),
      baseBall({ legalBall: false, extraType: "NO_BALL", extras: 1, totalRuns: 1 }),
      baseBall({ runsOffBat: 1, totalRuns: 1 }),
    ];
    for (const ball of balls) applyDelivery(state, ball);
    expect(state.runs).toBe(3);
    expect(state.extras).toBe(2);
    expect(state.legalBalls).toBe(1);
    expect(state.striker).toBe(hawks.players[1]); // single off the bat changed strike
  });

  it("scores byes and leg byes as extras and rotates strike on odd totals", () => {
    const state = initialState(hawks.players);
    applyDelivery(state, baseBall({ extraType: "BYE", extras: 2, totalRuns: 2, runsOffBat: 0 }));
    expect(state.runs).toBe(2);
    expect(state.extras).toBe(2);
    expect(state.legalBalls).toBe(1);
    expect(state.striker).toBe(hawks.players[0]); // even runs: no strike change
    applyDelivery(state, baseBall({ extraType: "LEG_BYE", extras: 1, totalRuns: 1, runsOffBat: 0, ballInOver: 2 }));
    expect(state.runs).toBe(3);
    expect(state.striker).toBe(hawks.players[1]); // odd runs: strike changed
  });

  it("completes an over only after six legal balls even with extras mixed in", () => {
    const state = initialState(hawks.players);
    const balls: NewBall[] = [
      baseBall({ legalBall: false, extraType: "WIDE", extras: 1, totalRuns: 1 }),
      baseBall({ ballInOver: 1 }),
      baseBall({ legalBall: false, extraType: "NO_BALL", extras: 1, totalRuns: 1 }),
      baseBall({ ballInOver: 2 }),
      baseBall({ ballInOver: 3 }),
      baseBall({ ballInOver: 4 }),
      baseBall({ ballInOver: 5 }),
      baseBall({ ballInOver: 6 }),
    ];
    for (const ball of balls) applyDelivery(state, ball);
    expect(state.legalBalls).toBe(6);
    expect(state.runs).toBe(2); // two wides
    expect(state.striker).toBe(hawks.players[1]); // strike rotated at end of over
  });

  it("tracks a full mixed over: dot, 1, 4, 6, wide, wicket", () => {
    const state = initialState(hawks.players);
    const balls: NewBall[] = [
      baseBall({ ballInOver: 1 }), // dot
      baseBall({ ballInOver: 2, runsOffBat: 1, totalRuns: 1 }), // single
      baseBall({ ballInOver: 3, runsOffBat: 4, totalRuns: 4 }), // four
      baseBall({ ballInOver: 4, runsOffBat: 6, totalRuns: 6 }), // six
      baseBall({ ballInOver: 5, legalBall: false, extraType: "WIDE", extras: 1, totalRuns: 1 }), // wide (not legal)
      baseBall({ ballInOver: 5, wicket: true, dismissal: "BOWLED", dismissedPlayer: state.striker, batsman: state.striker, nonStriker: state.nonStriker }), // wicket
    ];
    for (const ball of balls) applyDelivery(state, ball);
    expect(state.runs).toBe(12); // 0+1+4+6+1(wide)+0(wicket)
    expect(state.extras).toBe(1);
    expect(state.wickets).toBe(1);
    expect(state.legalBalls).toBe(5); // wide did not count
    expect(state.partnershipRuns).toBe(0); // wicket resets partnership
    expect(state.partnershipBalls).toBe(0);
  });

  it("computes run rate and overs text correctly with partial overs", () => {
    const state = initialState(hawks.players);
    for (let i = 0; i < 8; i += 1) applyDelivery(state, baseBall({ ballInOver: (i % 6) + 1 }));
    expect(state.legalBalls).toBe(8);
    expect(runRate(state.runs, state.legalBalls)).toBe(0);
    applyDelivery(state, baseBall({ runsOffBat: 4, totalRuns: 4, ballInOver: 3 }));
    expect(runRate(state.runs, state.legalBalls)).toBe(2.67); // 4 runs off 9 balls
    expect(oversText(state.legalBalls)).toBe("1.3");
  });

  it("builds a scorecard whose batter runs plus extras equal innings runs", () => {
    const balls: RecordedBall[] = [
      { ...baseBall({ ballInOver: 1, runsOffBat: 1, totalRuns: 1 }), sequence: 1 },
      { ...baseBall({ ballInOver: 2, runsOffBat: 4, totalRuns: 4 }), sequence: 2 },
      { ...baseBall({ ballInOver: 3, legalBall: false, extraType: "WIDE", extras: 1, totalRuns: 1 }), sequence: 3 },
      { ...baseBall({ ballInOver: 4, extraType: "BYE", extras: 2, totalRuns: 2 }), sequence: 4 },
      { ...baseBall({ ballInOver: 5, wicket: true, dismissal: "CAUGHT", dismissedPlayer: hawks.players[0] }), sequence: 5 },
    ];
    const card = buildInnings(match(), 1, balls);
    expect(card.runs).toBe(8);
    expect(card.extras).toBe(3);
    expect(card.wickets).toBe(1);
    expect(card.legalBalls).toBe(4);
    expect(card.overs).toBe("0.4");
    expect(card.batsmen.reduce((sum, b) => sum + b.runs, 0)).toBe(card.runs - card.extras);
  });
});

describe("prediction rules", () => {
  it("scores the published ladder and locks an over once a ball exists", () => {
    expect(pointsFor(9, 9)).toBe(25);
    expect(pointsFor(9, 10)).toBe(15);
    expect(pointsFor(9, 11)).toBe(10);
    expect(pointsFor(9, 12)).toBe(5);
    expect(pointsFor(9, 13)).toBe(2);
    expect(pointsFor(9, 20)).toBe(0);
    expect(minimumOpenOver([], 20)).toBe(0);
    expect(minimumOpenOver([{ overNumber: 0 }], 20)).toBe(1);
    expect(minimumOpenOver([{ overNumber: 0 }, { overNumber: 4 }], 20)).toBe(5);
    expect(minimumOpenOver([{ overNumber: 19 }], 20)).toBeNull();
  });
});

describe("prediction buckets", () => {
  it("maps runs to buckets", () => {
    expect(bucketFor(0)).toBe(0);
    expect(bucketFor(5)).toBe(0);
    expect(bucketFor(6)).toBe(1);
    expect(bucketFor(10)).toBe(1);
    expect(bucketFor(11)).toBe(2);
    expect(bucketFor(24)).toBe(2);
  });

  it("awards 10 for exact bucket, 3 for adjacent, 0 otherwise", () => {
    // Exact
    expect(pointsForBucket(0, 3)).toBe(10);
    expect(pointsForBucket(1, 8)).toBe(10);
    expect(pointsForBucket(2, 14)).toBe(10);
    // Adjacent
    expect(pointsForBucket(0, 7)).toBe(3);
    expect(pointsForBucket(1, 4)).toBe(3);
    expect(pointsForBucket(1, 12)).toBe(3);
    expect(pointsForBucket(2, 9)).toBe(3);
    // Non-adjacent
    expect(pointsForBucket(0, 12)).toBe(0);
    expect(pointsForBucket(2, 4)).toBe(0);
  });
});

describe("chat fallback moderation", () => {
  it("allows banter and blocks abuse without calling an AI service", () => {
    expect(fallbackModerate("What a shot over cover!").allowed).toBe(true);
    expect(fallbackModerate("kill yourself").allowed).toBe(false);
    expect(fallbackModerate("this match-fix is obvious").allowed).toBe(false);
    expect(fallbackModerate("see http://a.test and http://b.test and http://c.test").allowed).toBe(false);
  });
});
