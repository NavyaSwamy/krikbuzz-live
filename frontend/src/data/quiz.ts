export type QuizLevel = "beginner" | "intermediate" | "expert";

export interface QuizQuestion {
  level: QuizLevel;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export const QUIZ_LEVELS: { id: QuizLevel; label: string; desc: string; count: number }[] = [
  { id: "beginner", label: "Beginner", desc: "The basics every fan should know", count: 5 },
  { id: "intermediate", label: "Intermediate", desc: "For regular viewers", count: 5 },
  { id: "expert", label: "Expert", desc: "For the true connoisseur", count: 5 },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // Beginner
  { level: "beginner", question: "How many players are in a cricket team on the field?", options: ["9", "10", "11", "12"], answer: 2, explanation: "Each side fields 11 players — 2 batsmen, a bowler, a wicketkeeper and 7 fielders." },
  { level: "beginner", question: "How many overs are in a T20 innings?", options: ["10", "20", "30", "50"], answer: 1, explanation: "T20 = Twenty20 — each team bats for a maximum of 20 overs (120 legal balls)." },
  { level: "beginner", question: "What is a 'duck' in cricket?", options: ["A type of shot", "A score of zero", "A fielding position", "A bowling style"], answer: 1, explanation: "A duck is when a batter is dismissed without scoring — named because 'duck's egg' looks like a zero." },
  { level: "beginner", question: "Which country invented cricket?", options: ["Australia", "England", "India", "West Indies"], answer: 1, explanation: "Cricket originated in south-east England in the 16th century." },
  { level: "beginner", question: "What does 'LBW' stand for?", options: ["Leg Before Wicket", "Long Boundary Wicket", "Left Bat Wing", "Low Ball Wide"], answer: 0, explanation: "Leg Before Wicket — out when the ball hits the pad first and would have hit the stumps." },
  // Intermediate
  { level: "intermediate", question: "How many runs is a boundary hit worth?", options: ["2", "4", "6", "8"], answer: 1, explanation: "A boundary along the ground = 4 runs; over the rope = 6 runs." },
  { level: "intermediate", question: "What is a 'maiden over'?", options: ["An over with no runs scored", "An over with 6 dot balls", "The first over of an innings", "An over with a wicket"], answer: 0, explanation: "A maiden over is one where the bowler concedes zero runs — a dot-ball over." },
  { level: "intermediate", question: "Who holds the record for most runs in Test cricket?", options: ["Sachin Tendulkar", "Ricky Ponting", "Jacques Kallis", "Steve Smith"], answer: 2, explanation: "Jacques Kallis scored 13,289 Test runs — the most by any player." },
  { level: "intermediate", question: "What is the 'powerplay' in ODI cricket?", options: ["The last 10 overs", "The first 10 overs with fielding restrictions", "Extra time for rain", "A super over"], answer: 1, explanation: "First 10 overs: only 2 fielders outside the 30-yard circle, encouraging aggressive batting." },
  { level: "intermediate", question: "Which team won the first Cricket World Cup in 1975?", options: ["Australia", "England", "West Indies", "India"], answer: 2, explanation: "Clive Lloyd's West Indies beat Australia by 17 runs at Lord's." },
  // Expert
  { level: "expert", question: "What is the highest individual score in Test cricket?", options: ["501* by Brian Lara", "400* by Brian Lara", "499 by Len Hutton", "380 by Matthew Hayden"], answer: 1, explanation: "Brian Lara's 400* vs England, Antigua 2004 — the highest Test score ever." },
  { level: "expert", question: "Which bowler took 800 Test wickets?", options: ["Shane Warne", "Muttiah Muralitharan", "James Anderson", "Anil Kumble"], answer: 1, explanation: "Muralitharan's 800 Test wickets remain the record — 30 more than Warne's 708." },
  { level: "expert", question: "What does DLS stand for in rain-affected matches?", options: ["Daylight Saving System", "Duckworth-Lewis-Stern", "Dynamic League Score", "Direct Leg Side"], answer: 1, explanation: "Duckworth-Lewis-Stern method recalculates targets when rain interrupts limited-overs games." },
  { level: "expert", question: "Who scored the fastest Test century?", options: ["Misbah-ul-Haq", "AB de Villiers", "Brendon McCullum", "Shahid Afridi"], answer: 2, explanation: "Brendon McCullum's 54-ball century vs Australia, 2015 — the fastest in Test history." },
  { level: "expert", question: "In which year was the first T20 international played?", options: ["2003", "2005", "2007", "2009"], answer: 1, explanation: "The first T20I was Australia vs New Zealand, February 2005, at Auckland." },
];
