export type MatchStatus = "SCHEDULED" | "LIVE" | "INNINGS_BREAK" | "COMPLETED";

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  favoriteTeam: string | null;
  role: "FAN" | "ADMIN";
  createdAt: string;
}

export interface BatsmanCard {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
  dismissal: string | null;
  onStrike: boolean;
  atCrease: boolean;
}

export interface BowlerCard {
  name: string;
  legalBalls: number;
  maidens: number;
  runs: number;
  wickets: number;
  wides: number;
  noBalls: number;
}

export interface OverSummary {
  overNumber: number;
  runs: number;
  wickets: number;
  cumulative: number;
}

export interface OverChip {
  sequence: number;
  label: string;
}

export interface InningsCard {
  innings: number;
  battingCode: string;
  battingName: string;
  bowlingCode: string;
  bowlingName: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  extras: number;
  runRate: number;
  complete: boolean;
  striker: string | null;
  nonStriker: string | null;
  bowler: string | null;
  partnership: { runs: number; balls: number };
  batsmen: BatsmanCard[];
  bowlers: BowlerCard[];
  overSummaries: OverSummary[];
  thisOver: OverChip[];
}

export interface MatchMeta {
  id: string;
  slug: string;
  title: string;
  venue: string;
  city: string;
  format: string;
  status: MatchStatus;
  teamACode: string;
  teamAName: string;
  teamBCode: string;
  teamBName: string;
  oversLimit: number;
  currentInnings: number;
  target: number | null;
  resultText: string | null;
  tossText: string | null;
  battingFirst: string | null;
}

export interface MatchSnapshot {
  match: MatchMeta;
  innings: InningsCard[];
  requiredRate: { runs: number; balls: number; rate: number | null } | null;
  latestSequence: number;
  simulator: { running: boolean; speedMs: number } | null;
  summary: {
    firstRuns: number | null;
    firstWickets: number | null;
    firstOvers: string | null;
    secondRuns: number | null;
    secondWickets: number | null;
    secondOvers: string | null;
    ballsBowled: number;
  };
}

export interface BallEvent {
  sequence: number;
  innings: number;
  overNumber: number;
  ballInOver: number;
  legalBall: boolean;
  batsman: string;
  nonStriker: string;
  bowler: string;
  runsOffBat: number;
  extras: number;
  extraType: string;
  totalRuns: number;
  wicket: boolean;
  dismissal: string;
  dismissedPlayer: string | null;
  commentary: string;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  body: string;
  createdAt: string;
  status?: string;
  user: { username: string; displayName: string; avatarUrl?: string | null };
}

export interface Prediction {
  id: string;
  matchId: string;
  innings: number;
  overNumber: number;
  predictedRuns: number;
  predictedBucket?: number | null;
  actualRuns: number | null;
  points: number | null;
  settled: boolean;
  note: string | null;
  createdAt: string;
  match?: { title: string; slug: string; status: MatchStatus; teamAName: string; teamBName: string };
  user?: { username: string; displayName: string };
}

export const RUN_BUCKETS = [
  { index: 0, label: "0–5 runs", hint: "Tight bowling, dot balls" },
  { index: 1, label: "6–10 runs", hint: "Steady singles & twos" },
  { index: 2, label: "11+ runs", hint: "Boundary rush incoming" },
] as const;

export function bucketLabel(bucket: number | null | undefined): string {
  return RUN_BUCKETS[bucket ?? 0]?.label ?? "—";
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  points: number;
  correct: number;
  predictions: number;
  settled: number;
  movement: number;
}

export interface AiCommentaryItem {
  id: string;
  matchId: string;
  sequence: number | null;
  kind: string;
  text: string;
  source: string;
  createdAt: string;
}

export interface TeamProfile {
  code: string;
  name: string;
  city: string;
  players: string[];
}
