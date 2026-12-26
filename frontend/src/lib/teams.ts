/** Team presentation metadata. Codes match backend/src/domain/teams.ts.
 *  Colors represent each franchise's jersey identity. */
export const TEAM_META: Record<string, { short: string; color: string; glow: string; jersey: string }> = {
  HH: { short: "HH", color: "#F97316", glow: "rgba(249,115,22,0.4)", jersey: "linear-gradient(160deg,#FB923C 0%,#EA580C 55%,#7C2D12 100%)" },   // Hyderabad Hawks — sunset orange
  MT: { short: "MT", color: "#3B82F6", glow: "rgba(59,130,246,0.4)", jersey: "linear-gradient(160deg,#60A5FA 0%,#2563EB 55%,#1E3A8A 100%)" },    // Mumbai Tide — ocean blue
  BB: { short: "BB", color: "#FBBF24", glow: "rgba(251,191,36,0.4)", jersey: "linear-gradient(160deg,#FDE68A 0%,#D97706 55%,#78350F 100%)" },     // Bengaluru Blazers — royal amber
  CC: { short: "CC", color: "#EF4444", glow: "rgba(239,68,68,0.4)", jersey: "linear-gradient(160deg,#FCA5A5 0%,#DC2626 55%,#7F1D1D 100%)" },      // Chennai Chargers — crimson
  DR: { short: "DR", color: "#A78BFA", glow: "rgba(167,139,250,0.4)", jersey: "linear-gradient(160deg,#DDD6FE 0%,#7C3AED 55%,#4C1D95 100%)" },     // Delhi Royals — royal violet
  KC: { short: "KC", color: "#34D399", glow: "rgba(52,211,153,0.4)", jersey: "linear-gradient(160deg,#6EE7B7 0%,#059669 55%,#064E3B 100%)" },     // Kolkata Kings — emerald
  JJ: { short: "JJ", color: "#F472B6", glow: "rgba(244,114,182,0.4)", jersey: "linear-gradient(160deg,#FBCFE8 0%,#DB2777 55%,#831843 100%)" },     // Jaipur Jaguars — magenta
  PP: { short: "PP", color: "#22D3EE", glow: "rgba(34,211,238,0.4)", jersey: "linear-gradient(160deg,#A5F3FC 0%,#0891B2 55%,#164E63 100%)" },     // Punjab Panthers — cyan
};

export function teamColor(code: string): string {
  return TEAM_META[code]?.color ?? "#D4AF37";
}

export function teamGlow(code: string): string {
  return TEAM_META[code]?.glow ?? "rgba(212,175,55,0.35)";
}

export function teamJersey(code: string): string {
  return TEAM_META[code]?.jersey ?? "linear-gradient(160deg,#D4AF37,#8a6d1f)";
}

export function teamShort(code: string): string {
  return TEAM_META[code]?.short ?? code;
}
