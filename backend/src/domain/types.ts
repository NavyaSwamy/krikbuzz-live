export type ExtraType = "NONE" | "WIDE" | "NO_BALL" | "BYE" | "LEG_BYE";
export type Dismissal =
  | "NONE"
  | "BOWLED"
  | "CAUGHT"
  | "LBW"
  | "RUN_OUT"
  | "STUMPED"
  | "HIT_WICKET";

export type MatchPhase = "powerplay" | "middle" | "death";

/** A delivery the engine wants stored. Sequence is assigned by the database. */
export interface NewBall {
  innings: number;
  overNumber: number;
  ballInOver: number;
  legalBall: boolean;
  batsman: string;
  nonStriker: string;
  bowler: string;
  runsOffBat: number;
  extras: number;
  extraType: ExtraType;
  totalRuns: number;
  wicket: boolean;
  dismissal: Dismissal;
  dismissedPlayer: string | null;
  commentary: string;
}

export interface RecordedBall extends NewBall {
  sequence: number;
}

export interface EngineMatch {
  teamACode: string;
  teamAName: string;
  teamBCode: string;
  teamBName: string;
  squadA: string[];
  squadB: string[];
  battingFirst: string | null;
  oversLimit: number;
  currentInnings: number;
  target: number | null;
  status: "SCHEDULED" | "LIVE" | "INNINGS_BREAK" | "COMPLETED";
  resultText: string | null;
}

export type Plan =
  | { kind: "delivery"; ball: NewBall }
  | { kind: "innings_break"; target: number; summary: string }
  | { kind: "match_end"; resultText: string };

export interface ReplayState {
  order: string[];
  striker: string;
  nonStriker: string;
  nextIdx: number;
  legalBalls: number;
  runs: number;
  wickets: number;
  extras: number;
  partnershipRuns: number;
  partnershipBalls: number;
  out: Set<string>;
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

export interface RequiredRate {
  runs: number;
  balls: number;
  rate: number | null;
}
