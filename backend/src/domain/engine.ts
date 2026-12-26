import { pickWeighted } from "./rng.js";
import type { Dismissal, EngineMatch, ExtraType, MatchPhase, NewBall, Plan, RecordedBall, ReplayState } from "./types.js";

/**
 * Simplified T20 laws used by the simulator:
 * wides and no-balls are not legal deliveries, byes are legal and not charged to the bowler,
 * a wicket ends the partnership, and the innings ends on 10 wickets, the over limit, or a completed chase.
 * No free hit, DRS, or super over.
 */

const PHASE_WEIGHTS: Record<MatchPhase, { item: string; weight: number }[]> = {
  powerplay: [
    { item: "0", weight: 28 },
    { item: "1", weight: 30 },
    { item: "2", weight: 9 },
    { item: "3", weight: 1 },
    { item: "4", weight: 16 },
    { item: "6", weight: 7 },
    { item: "W", weight: 4 },
    { item: "WD", weight: 3 },
    { item: "NB", weight: 1 },
    { item: "B", weight: 1 },
  ],
  middle: [
    { item: "0", weight: 34 },
    { item: "1", weight: 34 },
    { item: "2", weight: 8 },
    { item: "3", weight: 1 },
    { item: "4", weight: 10 },
    { item: "6", weight: 4 },
    { item: "W", weight: 5 },
    { item: "WD", weight: 2 },
    { item: "NB", weight: 1 },
    { item: "B", weight: 1 },
  ],
  death: [
    { item: "0", weight: 22 },
    { item: "1", weight: 24 },
    { item: "2", weight: 8 },
    { item: "3", weight: 1 },
    { item: "4", weight: 18 },
    { item: "6", weight: 12 },
    { item: "W", weight: 8 },
    { item: "WD", weight: 4 },
    { item: "NB", weight: 2 },
    { item: "B", weight: 1 },
  ],
};

const DOTS = [
  (batter: string, bowler: string) => `${batter} defends ${bowler} solidly back down the pitch.`,
  (batter: string, bowler: string) => `${bowler} beats the bat. Dot ball to ${batter}.`,
  (batter: string, bowler: string) => `${batter} lets a wide one from ${bowler} go through.`,
  (batter: string, bowler: string) => `Played into the covers by ${batter}. No run off ${bowler}.`,
];

const SINGLES = [
  (batter: string, bowler: string) => `${batter} works ${bowler} into the gap for a single.`,
  (batter: string, bowler: string) => `${batter} nudges ${bowler} off the pads and takes one.`,
  (batter: string, bowler: string) => `A quick single. ${batter} calls ${bowler}'s delivery through point.`,
];

export function oversText(legalBalls: number): string {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

export function runRate(runs: number, legalBalls: number): number {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

export function sides(match: EngineMatch, innings: number) {
  if (!match.battingFirst) throw new Error("Toss is not set");
  const chaseCode = match.battingFirst === match.teamACode ? match.teamBCode : match.teamACode;
  const battingCode = innings === 1 ? match.battingFirst : chaseCode;
  const bowlingCode = battingCode === match.teamACode ? match.teamBCode : match.teamACode;
  const squad = (code: string) => (code === match.teamACode ? match.squadA : match.squadB);
  const name = (code: string) => (code === match.teamACode ? match.teamAName : match.teamBName);
  return {
    battingCode,
    bowlingCode,
    battingName: name(battingCode),
    bowlingName: name(bowlingCode),
    battingOrder: squad(battingCode),
    bowlingOrder: squad(bowlingCode),
  };
}

export function initialState(order: string[]): ReplayState {
  if (order.length < 11) throw new Error("A squad needs 11 players");
  return {
    order,
    striker: order[0],
    nonStriker: order[1],
    nextIdx: 2,
    legalBalls: 0,
    runs: 0,
    wickets: 0,
    extras: 0,
    partnershipRuns: 0,
    partnershipBalls: 0,
    out: new Set(),
  };
}

function swap(state: ReplayState) {
  const previous = state.striker;
  state.striker = state.nonStriker;
  state.nonStriker = previous;
}

/** Runs that change the strike. The wide penalty itself does not. */
export function runningRuns(ball: Pick<NewBall, "extraType" | "runsOffBat" | "extras">): number {
  if (ball.extraType === "WIDE") return 0;
  if (ball.extraType === "NO_BALL") return ball.runsOffBat;
  if (ball.extraType === "BYE" || ball.extraType === "LEG_BYE") return ball.extras;
  return ball.runsOffBat;
}

export function applyDelivery(state: ReplayState, ball: NewBall): void {
  state.runs += ball.totalRuns;
  state.extras += ball.extras;
  state.partnershipRuns += ball.totalRuns;

  let endOfOver = false;
  if (ball.legalBall) {
    state.legalBalls += 1;
    state.partnershipBalls += 1;
    endOfOver = state.legalBalls % 6 === 0;
  }

  if (ball.wicket) {
    state.wickets += 1;
    if (ball.dismissedPlayer) state.out.add(ball.dismissedPlayer);
    if (state.nextIdx < state.order.length) {
      const incoming = state.order[state.nextIdx];
      state.nextIdx += 1;
      if (ball.dismissedPlayer === state.nonStriker) state.nonStriker = incoming;
      else state.striker = incoming;
    }
    state.partnershipRuns = 0;
    state.partnershipBalls = 0;
  }

  if (endOfOver) swap(state);
  else if (runningRuns(ball) % 2 === 1) swap(state);
}

export function replay(order: string[], balls: NewBall[]): ReplayState {
  const state = initialState(order);
  for (const ball of balls) applyDelivery(state, ball);
  return state;
}

export function phaseFor(legalBalls: number, oversLimit: number): MatchPhase {
  const over = Math.floor(legalBalls / 6);
  const powerplay = oversLimit >= 20 ? 6 : Math.max(1, Math.round(oversLimit * 0.3));
  const deathStart = oversLimit >= 20 ? 15 : Math.max(powerplay + 1, oversLimit - 2);
  if (over < powerplay) return "powerplay";
  if (over >= deathStart) return "death";
  return "middle";
}

export function bowlingPool(order: string[]): string[] {
  return [order[10], order[9], order[8], order[7], order[6], order[5]];
}

export function bowlerForOver(overNumber: number, previous: string | null, order: string[]): string {
  const pool = bowlingPool(order);
  let index = overNumber % pool.length;
  if (pool[index] === previous) index = (index + 1) % pool.length;
  return pool[index];
}

function inningsComplete(state: ReplayState, match: EngineMatch, innings: number): boolean {
  if (state.wickets >= 10) return true;
  if (state.legalBalls >= match.oversLimit * 6) return true;
  if (innings === 2 && match.target != null && state.runs >= match.target) return true;
  return false;
}

function describeResult(match: EngineMatch, balls: RecordedBall[]): string {
  const first = sides(match, 1);
  const second = sides(match, 2);
  const firstBalls = balls.filter((ball) => ball.innings === 1);
  const secondBalls = balls.filter((ball) => ball.innings === 2);
  const firstState = replay(first.battingOrder, firstBalls);
  const secondState = replay(second.battingOrder, secondBalls);
  if (secondState.runs >= firstState.runs + 1) {
    const left = 10 - secondState.wickets;
    return `${second.battingName} won by ${left} wicket${left === 1 ? "" : "s"}`;
  }
  if (secondState.runs === firstState.runs) return "Match tied";
  const margin = firstState.runs - secondState.runs;
  return `${first.battingName} won by ${margin} run${margin === 1 ? "" : "s"}`;
}

function commentary(ball: NewBall, rng: () => number): string {
  if (ball.wicket) {
    const batter = ball.dismissedPlayer ?? ball.batsman;
    switch (ball.dismissal) {
      case "BOWLED":
        return `${ball.bowler} beats the inside edge and ${batter} is bowled.`;
      case "CAUGHT":
        return `${batter} goes for the shot and is caught off ${ball.bowler}.`;
      case "LBW":
        return `${batter} is trapped in front by ${ball.bowler}. LBW.`;
      case "STUMPED":
        return `${batter} misses the charge and is stumped off ${ball.bowler}.`;
      case "RUN_OUT":
        return `A mix-up in the middle, and ${batter} is run out.`;
      default:
        return `${batter} is hit on the boot and has to walk, hit wicket.`;
    }
  }
  if (ball.extraType === "WIDE") return `${ball.bowler} strays down the leg side. Wide.`;
  if (ball.extraType === "NO_BALL") {
    if (ball.runsOffBat >= 6) return `No-ball, and ${ball.batsman} sends it into the stands.`;
    if (ball.runsOffBat === 4) return `No-ball, and ${ball.batsman} punishes it for four.`;
    if (ball.runsOffBat === 1) return `No-ball. ${ball.batsman} takes the single off ${ball.bowler}.`;
    return `${ball.bowler} oversteps. No-ball.`;
  }
  if (ball.extraType === "BYE" || ball.extraType === "LEG_BYE") {
    return `${ball.extras} bye${ball.extras === 1 ? "" : "s"} as the ball runs past the keeper.`;
  }
  if (ball.runsOffBat === 0) return DOTS[Math.floor(rng() * DOTS.length)](ball.batsman, ball.bowler);
  if (ball.runsOffBat === 1) return SINGLES[Math.floor(rng() * SINGLES.length)](ball.batsman, ball.bowler);
  if (ball.runsOffBat === 2) return `${ball.batsman} places ${ball.bowler} into the outfield and comes back for two.`;
  if (ball.runsOffBat === 3) return `Three runs. ${ball.batsman} drives ${ball.bowler} and the fielders chase it.`;
  if (ball.runsOffBat === 4) return `${ball.batsman} finds the gap off ${ball.bowler} and picks up four.`;
  if (ball.runsOffBat >= 6) return `${ball.batsman} clears the rope off ${ball.bowler}. Six.`;
  return `${ball.batsman} faces ${ball.bowler}.`;
}

function rollOutcome(rng: () => number, phase: MatchPhase, boostBoundaries: boolean) {
  const weights = PHASE_WEIGHTS[phase].map((item) => ({ ...item }));
  if (boostBoundaries) {
    for (const item of weights) {
      if (item.item === "4" || item.item === "6") item.weight += 4;
    }
  }
  const token = pickWeighted(rng, weights);
  if (token === "WD") return { kind: "wide" as const };
  if (token === "B") {
    const runs = pickWeighted(rng, [
      { item: 1, weight: 70 },
      { item: 2, weight: 20 },
      { item: 4, weight: 10 },
    ]);
    return { kind: "bye" as const, runs };
  }
  if (token === "NB") {
    const runs = pickWeighted(rng, [
      { item: 0, weight: 60 },
      { item: 1, weight: 20 },
      { item: 4, weight: 15 },
      { item: 6, weight: 5 },
    ]);
    return { kind: "noball" as const, runs };
  }
  if (token === "W") {
    const dismissal = pickWeighted<Dismissal>(rng, [
      { item: "BOWLED", weight: 25 },
      { item: "CAUGHT", weight: 40 },
      { item: "LBW", weight: 18 },
      { item: "STUMPED", weight: 7 },
      { item: "HIT_WICKET", weight: 2 },
      { item: "RUN_OUT", weight: 8 },
    ]);
    const end = dismissal === "RUN_OUT" && rng() >= 0.7 ? "nonStriker" : "striker";
    return { kind: "wicket" as const, dismissal, end };
  }
  return { kind: "runs" as const, runs: Number(token) };
}

function blank(partial: Partial<NewBall> & Pick<NewBall, "innings" | "overNumber" | "ballInOver" | "batsman" | "nonStriker" | "bowler">): NewBall {
  return {
    legalBall: true,
    runsOffBat: 0,
    extras: 0,
    extraType: "NONE" satisfies ExtraType,
    totalRuns: 0,
    wicket: false,
    dismissal: "NONE",
    dismissedPlayer: null,
    commentary: "",
    ...partial,
  };
}

export function planNext(match: EngineMatch, balls: RecordedBall[], rng: () => number): Plan {
  if (match.status === "COMPLETED") {
    return { kind: "match_end", resultText: match.resultText ?? "Match completed" };
  }
  const innings = match.currentInnings === 0 ? 1 : match.currentInnings;
  const side = sides(match, innings);
  const inningsBalls = balls.filter((ball) => ball.innings === innings).sort((a, b) => a.sequence - b.sequence);
  const state = replay(side.battingOrder, inningsBalls);

  if (inningsComplete(state, match, innings)) {
    if (innings === 1) {
      const target = state.runs + 1;
      return {
        kind: "innings_break",
        target,
        summary: `${side.battingName} finish on ${state.runs}/${state.wickets}. ${side.bowlingName} need ${target}.`,
      };
    }
    return { kind: "match_end", resultText: describeResult(match, balls) };
  }

  const overNumber = Math.floor(state.legalBalls / 6);
  const ballInOver = (state.legalBalls % 6) + 1;
  const previousBowler = [...inningsBalls].reverse().find((ball) => ball.overNumber === overNumber - 1)?.bowler ?? null;
  const existingBowler = inningsBalls.find((ball) => ball.overNumber === overNumber)?.bowler;
  const bowler = existingBowler ?? bowlerForOver(overNumber, previousBowler, side.bowlingOrder);

  const ballsLeft = match.oversLimit * 6 - state.legalBalls;
  const need = match.target != null ? match.target - state.runs : 0;
  const required = ballsLeft > 0 ? (need * 6) / ballsLeft : 0;
  const outcome = rollOutcome(rng, phaseFor(state.legalBalls, match.oversLimit), innings === 2 && required >= 12);

  let ball: NewBall;
  if (outcome.kind === "wide") {
    ball = blank({
      innings,
      overNumber,
      ballInOver,
      batsman: state.striker,
      nonStriker: state.nonStriker,
      bowler,
      legalBall: false,
      extras: 1,
      extraType: "WIDE",
      totalRuns: 1,
    });
  } else if (outcome.kind === "bye") {
    ball = blank({
      innings,
      overNumber,
      ballInOver,
      batsman: state.striker,
      nonStriker: state.nonStriker,
      bowler,
      extras: outcome.runs,
      extraType: "BYE",
      totalRuns: outcome.runs,
    });
  } else if (outcome.kind === "noball") {
    ball = blank({
      innings,
      overNumber,
      ballInOver,
      batsman: state.striker,
      nonStriker: state.nonStriker,
      bowler,
      legalBall: false,
      runsOffBat: outcome.runs,
      extras: 1,
      extraType: "NO_BALL",
      totalRuns: 1 + outcome.runs,
    });
  } else if (outcome.kind === "wicket") {
    const dismissed = outcome.end === "nonStriker" ? state.nonStriker : state.striker;
    ball = blank({
      innings,
      overNumber,
      ballInOver,
      batsman: state.striker,
      nonStriker: state.nonStriker,
      bowler,
      wicket: true,
      dismissal: outcome.dismissal,
      dismissedPlayer: dismissed,
    });
  } else {
    ball = blank({
      innings,
      overNumber,
      ballInOver,
      batsman: state.striker,
      nonStriker: state.nonStriker,
      bowler,
      runsOffBat: outcome.runs,
      totalRuns: outcome.runs,
    });
  }

  ball.commentary = commentary(ball, rng);
  return { kind: "delivery", ball };
}
