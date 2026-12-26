export type RecordCategory = "batting" | "bowling" | "worldcup" | "partnership" | "team";

export interface CricketRecord {
  category: RecordCategory;
  categoryLabel: string;
  title: string;
  player?: string;
  value: string;
  detail: string;
  format: string;
  date?: string;
  image: string;
}

export const RECORDS: CricketRecord[] = [
  {
    category: "batting",
    categoryLabel: "Highest individual score",
    title: "Brian Lara — 400*",
    player: "Brian Lara (WI)",
    value: "400*",
    detail: "vs England, Antigua, 2004 — the highest score in Test history, built over 753 minutes.",
    format: "Test",
    date: "2004",
    image: "/cricket/rc-lara-400.jpg",
  },
  {
    category: "batting",
    categoryLabel: "Highest ODI score",
    title: "Rohit Sharma — 264",
    player: "Rohit Sharma (IND)",
    value: "264",
    detail: "vs Sri Lanka, Kolkata, 2014 — the highest individual ODI innings, with 33 fours and 9 sixes.",
    format: "ODI",
    date: "2014",
    image: "/cricket/rc-kohli-200.jpg",
  },
  {
    category: "batting",
    categoryLabel: "Most ODI runs",
    title: "Sachin Tendulkar — 18,426",
    player: "Sachin Tendulkar (IND)",
    value: "18,426",
    detail: "Across 463 ODIs — nearly 5,000 runs clear of second place. The ODI run record that may stand forever.",
    format: "ODI career",
    image: "/cricket/rc-scoreboard.jpg",
  },
  {
    category: "bowling",
    categoryLabel: "Most Test wickets",
    title: "Muttiah Muralitharan — 800",
    player: "Muttiah Muralitharan (SL)",
    value: "800",
    detail: "In 133 Tests at 22.16 — 30 more than Shane Warne. The highest wicket tally in Test history.",
    format: "Test career",
    image: "/cricket/rc-muralitharan.jpg",
  },
  {
    category: "bowling",
    categoryLabel: "Best Test figures",
    title: "Jim Laker — 9/37",
    player: "Jim Laker (ENG)",
    value: "9/37",
    detail: "vs Australia, Old Trafford, 1956 — the best figures in Test history, on a turning pitch.",
    format: "Test innings",
    date: "1956",
    image: "/cricket/rc-muralitharan.jpg",
  },
  {
    category: "worldcup",
    categoryLabel: "Most World Cup runs",
    title: "Ricky Ponting — 1,674",
    player: "Ricky Ponting (AUS)",
    value: "1,674",
    detail: "Across 5 ODI World Cups — the most runs ever scored in World Cup history.",
    format: "ODI WC career",
    image: "/cricket/rc-scoreboard.jpg",
  },
  {
    category: "worldcup",
    categoryLabel: "Most World Cup wickets",
    title: "Glenn McGrath — 71",
    player: "Glenn McGrath (AUS)",
    value: "71",
    detail: "Across 5 World Cups — the most wickets in ODI World Cup history, including two final wins.",
    format: "ODI WC career",
    image: "/cricket/rc-muralitharan.jpg",
  },
  {
    category: "partnership",
    categoryLabel: "Highest Test partnership",
    title: "Kumar Sangakkara & Mahela Jayawardene — 624",
    player: "Sri Lanka",
    value: "624",
    detail: "2nd wicket, vs India, Colombo, 2009 — the highest partnership in Test history.",
    format: "Test",
    date: "2009",
    image: "/cricket/rc-lara-400.jpg",
  },
  {
    category: "partnership",
    categoryLabel: "Highest ODI partnership",
    title: "Rohit Sharma & KL Rahul — 317",
    player: "India",
    value: "317",
    detail: "1st wicket vs Sri Lanka, Kolkata, 2023 — the highest ODI partnership, breaking the 15-year record.",
    format: "ODI",
    date: "2023",
    image: "/cricket/rc-kohli-200.jpg",
  },
  {
    category: "team",
    categoryLabel: "Highest Test team score",
    title: "England — 903/7d",
    player: "England",
    value: "903/7d",
    detail: "vs Australia, The Oval, 1938 — the highest team innings in Test history, with Len Hutton's 364.",
    format: "Test innings",
    date: "1938",
    image: "/cricket/rc-stadium.jpg",
  },
  {
    category: "team",
    categoryLabel: "Highest ODI team score",
    title: "England — 481/6",
    player: "England",
    value: "481/6",
    detail: "vs Netherlands, Amsterdam, 2023 — the highest ODI innings, powered by 400+ run openers.",
    format: "ODI",
    date: "2023",
    image: "/cricket/rc-scoreboard.jpg",
  },
  {
    category: "team",
    categoryLabel: "Highest T20 team score",
    title: "England — 241/4",
    player: "England",
    value: "241/4",
    detail: "vs Netherlands, Amsterdam, 2022 — the highest T20 international innings at the time.",
    format: "T20I",
    date: "2022",
    image: "/cricket/rc-stadium.jpg",
  },
];
