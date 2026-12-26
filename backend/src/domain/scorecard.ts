import { oversText, replay, runRate, sides } from "./engine.js";
import type { BowlerCard, EngineMatch, InningsCard, OverChip, RecordedBall, RequiredRate } from "./types.js";

export function bowlerConceded(ball: Pick<RecordedBall, "extraType" | "totalRuns" | "runsOffBat">): number {
  if (ball.extraType === "BYE" || ball.extraType === "LEG_BYE") return 0;
  if (ball.extraType === "WIDE" || ball.extraType === "NO_BALL") return ball.totalRuns;
  return ball.runsOffBat;
}

function dismissalText(ball: RecordedBall): string {
  if (ball.dismissal === "RUN_OUT") return "run out";
  if (ball.dismissal === "BOWLED") return `b ${ball.bowler}`;
  if (ball.dismissal === "CAUGHT") return `c & b ${ball.bowler}`;
  if (ball.dismissal === "LBW") return `lbw b ${ball.bowler}`;
  if (ball.dismissal === "STUMPED") return `st ${ball.bowler}`;
  if (ball.dismissal === "HIT_WICKET") return `hit wicket b ${ball.bowler}`;
  return "out";
}

export function buildInnings(match: EngineMatch, innings: number, balls: RecordedBall[]): InningsCard {
  const side = sides(match, innings);
  const inningsBalls = balls.filter((ball) => ball.innings === innings).sort((a, b) => a.sequence - b.sequence);
  const state = replay(side.battingOrder, inningsBalls);
  const complete =
    state.wickets >= 10 ||
    state.legalBalls >= match.oversLimit * 6 ||
    (innings === 2 && match.target != null && state.runs >= match.target);

  const batsmen = side.battingOrder.map((name) => {
    const faced = inningsBalls.filter((ball) => ball.batsman === name && (ball.legalBall || ball.extraType === "NO_BALL"));
    const wicketBall = inningsBalls.find((ball) => ball.dismissedPlayer === name);
    return {
      name,
      runs: inningsBalls.filter((ball) => ball.batsman === name).reduce((sum, ball) => sum + ball.runsOffBat, 0),
      balls: faced.length,
      fours: inningsBalls.filter((ball) => ball.batsman === name && ball.runsOffBat === 4).length,
      sixes: inningsBalls.filter((ball) => ball.batsman === name && ball.runsOffBat >= 6).length,
      out: state.out.has(name),
      dismissal: wicketBall ? dismissalText(wicketBall) : null,
      onStrike: !complete && state.striker === name,
      atCrease: !complete && (state.striker === name || state.nonStriker === name),
    };
  });

  const bowlerNames: string[] = [];
  for (const ball of inningsBalls) {
    if (!bowlerNames.includes(ball.bowler)) bowlerNames.push(ball.bowler);
  }
  const bowlers: BowlerCard[] = bowlerNames.map((name) => {
    const delivered = inningsBalls.filter((ball) => ball.bowler === name);
    const byOver = new Map<number, RecordedBall[]>();
    for (const ball of delivered) {
      const list = byOver.get(ball.overNumber) ?? [];
      list.push(ball);
      byOver.set(ball.overNumber, list);
    }
    let maidens = 0;
    for (const overBalls of byOver.values()) {
      const legal = overBalls.filter((ball) => ball.legalBall).length;
      const conceded = overBalls.reduce((sum, ball) => sum + bowlerConceded(ball), 0);
      if (legal >= 6 && conceded === 0) maidens += 1;
    }
    return {
      name,
      legalBalls: delivered.filter((ball) => ball.legalBall).length,
      maidens,
      runs: delivered.reduce((sum, ball) => sum + bowlerConceded(ball), 0),
      wickets: delivered.filter((ball) => ball.wicket && ball.dismissal !== "RUN_OUT").length,
      wides: delivered.filter((ball) => ball.extraType === "WIDE").length,
      noBalls: delivered.filter((ball) => ball.extraType === "NO_BALL").length,
    };
  });

  const summaries = new Map<number, { runs: number; wickets: number }>();
  for (const ball of inningsBalls) {
    const current = summaries.get(ball.overNumber) ?? { runs: 0, wickets: 0 };
    current.runs += ball.totalRuns;
    if (ball.wicket) current.wickets += 1;
    summaries.set(ball.overNumber, current);
  }
  let cumulative = 0;
  const overSummaries = [...summaries.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([overNumber, summary]) => {
      cumulative += summary.runs;
      return { overNumber, runs: summary.runs, wickets: summary.wickets, cumulative };
    });

  const lastOver = inningsBalls.length ? inningsBalls[inningsBalls.length - 1].overNumber : null;
  const thisOver: OverChip[] =
    lastOver == null
      ? []
      : inningsBalls
          .filter((ball) => ball.overNumber === lastOver)
          .map((ball) => ({ sequence: ball.sequence, label: chipLabel(ball) }));

  const currentBowler = inningsBalls.length && !complete ? inningsBalls[inningsBalls.length - 1].bowler : null;

  return {
    innings,
    battingCode: side.battingCode,
    battingName: side.battingName,
    bowlingCode: side.bowlingCode,
    bowlingName: side.bowlingName,
    runs: state.runs,
    wickets: state.wickets,
    legalBalls: state.legalBalls,
    overs: oversText(state.legalBalls),
    extras: state.extras,
    runRate: runRate(state.runs, state.legalBalls),
    complete,
    striker: complete ? null : state.striker,
    nonStriker: complete ? null : state.nonStriker,
    bowler: currentBowler,
    partnership: { runs: state.partnershipRuns, balls: state.partnershipBalls },
    batsmen,
    bowlers,
    overSummaries,
    thisOver,
  };
}

function chipLabel(ball: RecordedBall): string {
  if (ball.wicket && ball.totalRuns === 0) return "W";
  if (ball.wicket) return `${ball.totalRuns}W`;
  if (ball.extraType === "WIDE") return ball.totalRuns > 1 ? `${ball.totalRuns}wd` : "wd";
  if (ball.extraType === "NO_BALL") return ball.runsOffBat > 0 ? `${ball.totalRuns}nb` : "nb";
  if (ball.extraType === "BYE" || ball.extraType === "LEG_BYE") return `${ball.extras}b`;
  return String(ball.totalRuns);
}

export function requiredRate(match: EngineMatch, cards: InningsCard[]): RequiredRate | null {
  const chase = cards.find((card) => card.innings === 2);
  if (!chase || chase.complete || match.target == null) return null;
  const runs = Math.max(0, match.target - chase.runs);
  const balls = Math.max(0, match.oversLimit * 6 - chase.legalBalls);
  if (runs === 0) return { runs: 0, balls, rate: 0 };
  return { runs, balls, rate: balls > 0 ? Number(((runs * 6) / balls).toFixed(2)) : null };
}

export function teamRunsFromBalls(balls: Pick<RecordedBall, "totalRuns">[]): number {
  return balls.reduce((sum, ball) => sum + ball.totalRuns, 0);
}
