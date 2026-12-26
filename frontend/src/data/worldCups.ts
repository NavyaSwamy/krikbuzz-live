export type CupFormat = "odi-men" | "t20-men" | "odi-women" | "t20-women";

export interface WorldCup {
  format: CupFormat;
  formatLabel: string;
  editions: {
    year: number;
    champion: string;
    runnerUp: string;
    host: string;
    finalScore?: string;
    note?: string;
  }[];
}

export const WORLD_CUPS: WorldCup[] = [
  {
    format: "odi-men",
    formatLabel: "Men's ODI World Cup",
    editions: [
      { year: 1975, champion: "West Indies", runnerUp: "Australia", host: "England", finalScore: "WI won by 17 runs" },
      { year: 1979, champion: "West Indies", runnerUp: "England", host: "England", finalScore: "WI won by 92 runs" },
      { year: 1983, champion: "India", runnerUp: "West Indies", host: "England", finalScore: "IND won by 43 runs", note: "The greatest underdog story in sport" },
      { year: 1987, champion: "Australia", runnerUp: "England", host: "India & Pakistan", finalScore: "AUS won by 7 runs" },
      { year: 1992, champion: "Pakistan", runnerUp: "England", host: "Australia & New Zealand", finalScore: "PAK won by 22 runs" },
      { year: 1996, champion: "Sri Lanka", runnerUp: "Australia", host: "India, Pakistan & Sri Lanka", finalScore: "SL won by 7 wickets" },
      { year: 1999, champion: "Australia", runnerUp: "Pakistan", host: "England", finalScore: "AUS won by 8 wickets" },
      { year: 2003, champion: "Australia", runnerUp: "India", host: "South Africa", finalScore: "AUS won by 125 runs" },
      { year: 2007, champion: "Australia", runnerUp: "Sri Lanka", host: "West Indies", finalScore: "AUS won by 53 runs" },
      { year: 2011, champion: "India", runnerUp: "Sri Lanka", host: "India, Sri Lanka & Bangladesh", finalScore: "IND won by 6 wickets", note: "Dhoni's six sealed it at the Wankhede" },
      { year: 2015, champion: "Australia", runnerUp: "New Zealand", host: "Australia & New Zealand", finalScore: "AUS won by 7 wickets" },
      { year: 2019, champion: "England", runnerUp: "New Zealand", host: "England", finalScore: "ENG won by boundary count" },
      { year: 2023, champion: "Australia", runnerUp: "India", host: "India", finalScore: "AUS won by 6 wickets" },
    ],
  },
  {
    format: "t20-men",
    formatLabel: "Men's T20 World Cup",
    editions: [
      { year: 2007, champion: "India", runnerUp: "Pakistan", host: "South Africa", finalScore: "IND won by 5 runs", note: "Rain-reduced final in Johannesburg" },
      { year: 2009, champion: "Pakistan", runnerUp: "Sri Lanka", host: "England", finalScore: "PAK won by 8 wickets" },
      { year: 2010, champion: "England", runnerUp: "Australia", host: "West Indies", finalScore: "ENG won by 7 wickets" },
      { year: 2012, champion: "West Indies", runnerUp: "Sri Lanka", host: "Sri Lanka", finalScore: "WI won by 36 runs" },
      { year: 2014, champion: "Sri Lanka", runnerUp: "India", host: "Bangladesh", finalScore: "SL won by 6 wickets" },
      { year: 2016, champion: "West Indies", runnerUp: "England", host: "India", finalScore: "WI won by 4 wickets" },
      { year: 2021, champion: "Australia", runnerUp: "New Zealand", host: "UAE & Oman", finalScore: "AUS won by 8 wickets" },
      { year: 2022, champion: "England", runnerUp: "Pakistan", host: "Australia", finalScore: "ENG won by 5 wickets" },
      { year: 2024, champion: "South Africa", runnerUp: "Barbados", host: "West Indies & USA", finalScore: "SA won by 5 runs" },
    ],
  },
  {
    format: "odi-women",
    formatLabel: "Women's ODI World Cup",
    editions: [
      { year: 1973, champion: "England", runnerUp: "Australia", host: "England", finalScore: "ENG won by 68 runs" },
      { year: 1978, champion: "India", runnerUp: "England", host: "India", finalScore: "IND won by 9 wickets" },
      { year: 1982, champion: "Australia", runnerUp: "England", host: "New Zealand", finalScore: "AUS won by 14 runs" },
      { year: 1988, champion: "Australia", runnerUp: "England", host: "Australia", finalScore: "AUS won by 110 runs" },
      { year: 1993, champion: "Australia", runnerUp: "England", host: "England", finalScore: "AUS won by 67 runs" },
      { year: 1997, champion: "Australia", runnerUp: "India", host: "India", finalScore: "AUS won by 5 runs" },
      { year: 2000, champion: "Australia", runnerUp: "New Zealand", host: "New Zealand", finalScore: "AUS won by 70 runs" },
      { year: 2005, champion: "Australia", runnerUp: "India", host: "South Africa", finalScore: "AUS won by 98 runs" },
      { year: 2009, champion: "Australia", runnerUp: "New Zealand", host: "Australia", finalScore: "AUS won by 5 wickets" },
      { year: 2013, champion: "Australia", runnerUp: "West Indies", host: "India", finalScore: "AUS won by 114 runs" },
      { year: 2017, champion: "England", runnerUp: "India", host: "England", finalScore: "ENG won by 9 runs" },
      { year: 2022, champion: "Australia", runnerUp: "England", host: "New Zealand", finalScore: "AUS won by 71 runs" },
      { year: 2025, champion: "Australia", runnerUp: "England", host: "India", finalScore: "AUS won by 7 wickets" },
    ],
  },
  {
    format: "t20-women",
    formatLabel: "Women's T20 World Cup",
    editions: [
      { year: 2009, champion: "England", runnerUp: "New Zealand", host: "England", finalScore: "ENG won by 6 wickets" },
      { year: 2010, champion: "Australia", runnerUp: "New Zealand", host: "West Indies", finalScore: "AUS won by 7 wickets" },
      { year: 2012, champion: "Australia", runnerUp: "England", host: "Sri Lanka", finalScore: "AUS won by 8 wickets" },
      { year: 2014, champion: "Australia", runnerUp: "England", host: "Bangladesh", finalScore: "AUS won by 6 wickets" },
      { year: 2016, champion: "Australia", runnerUp: "West Indies", host: "India", finalScore: "AUS won by 8 wickets" },
      { year: 2018, champion: "Australia", runnerUp: "England", host: "West Indies", finalScore: "AUS won by 5 runs" },
      { year: 2020, champion: "Australia", runnerUp: "India", host: "Australia", finalScore: "AUS won by 85 runs" },
      { year: 2023, champion: "Australia", runnerUp: "England", host: "South Africa", finalScore: "AUS won by 19 runs" },
      { year: 2024, champion: "New Zealand", runnerUp: "South Africa", host: "UAE", finalScore: "NZ won by 32 runs" },
    ],
  },
];
