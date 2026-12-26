export interface Rivalry {
  name: string;
  teams: [string, string];
  image: string;
  story: string;
  facts: string[];
}

export const RIVALRIES: Rivalry[] = [
  {
    name: "India vs Pakistan",
    teams: ["India", "Pakistan"],
    image: "/cricket/rv-ind-pak.jpg",
    story:
      "More than a match — a partition's echo on a cricket field. Since their first Test in 1952, every India–Pakistan contest carries a billion emotions. Games are sold out years in advance and neutral venues become cauldrons.",
    facts: ["First Test: October 1952, Delhi", "ODI World Cup meetings: 5", "T20 World Cup meetings: 3", "Matches often played in Dubai, Sharjah or Asia Cup venues"],
  },
  {
    name: "The Ashes",
    teams: ["England", "Australia"],
    image: "/cricket/rv-ashes.jpg",
    story:
      "Born from a satirical obituary in 1882, the Ashes is sport's oldest rivalry. England and Australia have contested the urn for 140+ years through wars, bodyline tours and timeless Tests at The Gabba and Lord's.",
    facts: ["First contested 1882", "Series played biennially since 1998", "Australia lead the overall series historically", "The urn itself is tiny — just 2 inches of terracotta"],
  },
  {
    name: "India vs Australia",
    teams: ["India", "Australia"],
    image: "/cricket/rv-ind-aus.jpg",
    story:
      "From the 2001 Kolkata Test — VVS Laxman's 281 and Rahul Dravid's 180 — to the 2023 World Cup final, India–Australia has produced cricket's most dramatic contests. Border-Gavaskar Trophy meetings are appointment viewing.",
    facts: ["First Test: December 1947, Adelaide", "2001 Kolkata: India followed-on, won by 171 runs", "2023 ODI WC final: Australia won by 6 wickets", "Border-Gavaskar Trophy contested since 1996"],
  },
  {
    name: "England vs South Africa",
    teams: ["England", "South Africa"],
    image: "/cricket/rv-eng-sa.jpg",
    story:
      "The Proteas' aggression against England's depth has produced modern classics — from the 1999 World Cup semi-final to dramatic T20 chases. A rivalry of contrasting cricketing cultures.",
    facts: ["First Test: 1889, Cape Town", "1999 WC semi-final: SA chased 326 in 22.1 overs", "2022 T20 WC semi-final: SA beat ENG by 7 runs", "Basil D'Oliveira affair (1970) changed cricket politics"],
  },
  {
    name: "India vs England",
    teams: ["India", "England"],
    image: "/cricket/rv-ind-eng.jpg",
    story:
      "Cricket's oldest international rivalry began in 1932. From spin duels at Chennai to Bazball at Edgbaston, India–England Tests are chess matches — and their ODI meetings are blockbuster events.",
    facts: ["First Test: June 1932, Lord's", "India's first-ever Test win: at Madras, 1952", "2011 WC final: India beat England at Mumbai", "2021–23 series: India won in England for first time in 50 years"],
  },
  {
    name: "Australia vs South Africa",
    teams: ["Australia", "South Africa"],
    image: "/cricket/rv-aus-sa.jpg",
    story:
      "Two of cricket's most powerful teams, meeting in World Cup finals and epic series. The 1999 semi-final at Edgbaston — Donald's 11/30 — is one of the greatest bowling displays ever seen.",
    facts: ["First Test: 1885/86, Port Elizabeth", "1999 WC semi-final: SA beat AUS by 1 run", "2023 ODI WC group match: SA beat AUS by 3 runs", "2024 T20 WC final: SA beat AUS by 7 runs"],
  },
];
