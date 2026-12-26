export const POINT_LADDER = [
  { maxDiff: 0, points: 25, label: "Exact over" },
  { maxDiff: 1, points: 15, label: "Off by 1" },
  { maxDiff: 2, points: 10, label: "Off by 2" },
  { maxDiff: 3, points: 5, label: "Off by 3" },
  { maxDiff: 4, points: 2, label: "Off by 4" },
] as const;

/** Runs in an over include extras. Fans are scoring the team total off that over. */
export function pointsFor(predicted: number, actual: number): number {
  const diff = Math.abs(predicted - actual);
  const rung = POINT_LADDER.find((item) => diff <= item.maxDiff);
  return rung?.points ?? 0;
}

/**
 * The current over is locked as soon as it contains any delivery, including a wide.
 * Every over above that one is still open. Before the first ball, over 0 is open.
 */
export function minimumOpenOver(balls: { overNumber: number }[], oversLimit: number): number | null {
  if (oversLimit <= 0) return null;
  if (balls.length === 0) return 0;
  const maxOver = Math.max(...balls.map((ball) => ball.overNumber));
  const next = maxOver + 1;
  return next >= oversLimit ? null : next;
}

export function overRuns(balls: { overNumber: number; totalRuns: number }[], overNumber: number): number {
  return balls.filter((ball) => ball.overNumber === overNumber).reduce((sum, ball) => sum + ball.totalRuns, 0);
}

export function legalBallsInOver(balls: { overNumber: number; legalBall: boolean }[], overNumber: number): number {
  return balls.filter((ball) => ball.overNumber === overNumber && ball.legalBall).length;
}

/** Prediction buckets for total runs in an over. */
export const RUN_BUCKETS = [
  { index: 0, label: "0–5 runs", min: 0, max: 5 },
  { index: 1, label: "6–10 runs", min: 6, max: 10 },
  { index: 2, label: "11+ runs", min: 11, max: Infinity },
] as const;

export type RunBucket = 0 | 1 | 2;

export function bucketFor(runs: number): RunBucket {
  if (runs <= 5) return 0;
  if (runs <= 10) return 1;
  return 2;
}

/** 10 points exact bucket, 3 points adjacent bucket, 0 otherwise. */
export function pointsForBucket(predictedBucket: number, actualRuns: number): number {
  const actual = bucketFor(actualRuns);
  const diff = Math.abs(predictedBucket - actual);
  if (diff === 0) return 10;
  if (diff === 1) return 3;
  return 0;
}
