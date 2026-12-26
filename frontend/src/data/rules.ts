export interface Rule {
  id: string;
  title: string;
  icon: string;
  summary: string;
  detail: string;
  diagram?: "pitch" | "lbw" | "wide" | "runout" | "powerplay" | "freehit" | "drs" | "dls";
}

export const FORMATS = [
  {
    name: "Test Cricket",
    years: "Since 1877",
    overs: "Unlimited (90 overs/day)",
    days: "5 days",
    description:
      "The ultimate examination. Two innings each, no time limit — matches can last five days. Technique, patience and mental endurance decide contests. The Ashes and Border-Gavaskar Trophy are Test cricket's crown jewels.",
    image: "/cricket/fmt-test.jpg",
  },
  {
    name: "ODI Cricket",
    years: "Since 1971",
    overs: "50 overs per side",
    days: "1 day",
    description:
      "One Day Internationals balance bat and ball across a full day. Colourful kits, white balls, 360-degree fields. The Cricket World Cup is ODI cricket's biggest stage.",
    image: "/cricket/dx-batsman.jpg",
  },
  {
    name: "T20 Cricket",
    years: "Since 2003",
    overs: "20 overs per side",
    days: "~3 hours",
    description:
      "Twenty overs, three hours, non-stop entertainment. Powerplays, death overs and mystery spinners — T20 made cricket the world's fastest-growing sport.",
    image: "/cricket/fmt-t20.jpg",
  },
];

export const RULES: Rule[] = [
  {
    id: "batting",
    title: "Batting",
    icon: "🏏",
    summary: "Score runs by hitting the ball",
    detail:
      "The striker guards the crease and scores by hitting the ball to the boundary (4 runs) or running between wickets (1 run per run). The non-striker mirrors at the other end. Batting is part art, part combat — footwork decides everything.",
    diagram: "pitch",
  },
  {
    id: "bowling",
    title: "Bowling",
    icon: "🎯",
    summary: "Dismiss the batter",
    detail:
      "The bowler delivers six legal balls per over from one end. Swing, seam, spin and pace are weapons. A maiden over (no runs) is a bowler's delight; an economy under 5 in ODIs is excellent.",
    diagram: "pitch",
  },
  {
    id: "fielding",
    title: "Fielding",
    icon: "🧤",
    summary: "Stop runs, take catches",
    detail:
      "Eleven fielders spread across the ground — slips, gully, point, cover, mid-off, mid-on, mid-wicket, square leg, fine leg, third man, long-off. Direct hits for run-outs, diving catches and boundary saves win matches.",
    diagram: "pitch",
  },
  {
    id: "lbw",
    title: "LBW — Leg Before Wicket",
    icon: "🦵",
    summary: "Pad before bat = out",
    detail:
      "If the ball hits the batter's pad first and would have hit the stumps, the batter is out LBW — unless they were offering a shot (batting or pad outside the line). Umpires judge pitch, impact point and stump line.",
    diagram: "lbw",
  },
  {
    id: "wide",
    title: "Wide & No-ball",
    icon: "↔️",
    summary: "Illegal deliveries",
    detail:
      "A wide is called when the ball passes outside the batsman's reach — 1 extra run plus a re-bowl. A no-ball is an illegal delivery (overstepping the crease, height infringement) — 1 extra run, free hit in T20/ODI, and the batter can't be out except run-out.",
    diagram: "wide",
  },
  {
    id: "runout",
    title: "Run Out & Stumping",
    icon: "⚡",
    summary: "Break the crease",
    detail:
      "A run-out happens when a fielder breaks the wicket while a runner is short of the crease — the bails must be dislodged. A stumping is a run-out off the bowler when the keeper removes the bails while the batter is out of the crease.",
    diagram: "runout",
  },
  {
    id: "powerplay",
    title: "Powerplay",
    icon: "⚡",
    summary: "Fielding restrictions",
    detail:
      "In ODIs, the first 10 overs have only 2 fielders outside the 30-yard circle — batters feast. Overs 11–40 allow 4 outsiders. In T20s, the first 6 overs are the powerplay with 5 fielding restrictions.",
    diagram: "powerplay",
  },
  {
    id: "freehit",
    title: "Free Hit",
    icon: "🔥",
    summary: "No-ball bonus",
    detail:
      "After a no-ball in T20 and ODI cricket, the next ball is a free hit — the batter cannot be dismissed except by run-out. It's the most exciting single delivery in limited-overs cricket.",
    diagram: "freehit",
  },
  {
    id: "drs",
    title: "DRS",
    icon: "📺",
    summary: "Decision Review System",
    detail:
      "Teams can challenge umpiring decisions using ball-tracking, edge detection and hotspot technology. Each team gets 2 unsuccessful reviews per innings. DRS has made decisions more accurate but debates continue.",
    diagram: "drs",
  },
  {
    id: "dls",
    title: "Duckworth-Lewis-Stern",
    icon: "🌧️",
    summary: "Rain-adjusted targets",
    detail:
      "When rain interrupts limited-overs matches, the DLS method recalculates targets based on overs and wickets remaining. It replaced the old average-run-rate method in 1997 and remains the fairest rain rule.",
    diagram: "dls",
  },
];
