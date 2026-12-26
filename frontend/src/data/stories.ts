export interface Story {
  title: string;
  image: string;
  text: string;
}

export const STORIES: Story[] = [
  {
    title: "The innings that saved a career",
    image: "/cricket/st-moment.jpg",
    text: "In 2001, VVS Laxman walked out at 1 for 2 against Australia at Eden Gardens — and made 281. Rahul Dravid added 180. India followed on, then won by 171 runs. Laxman later said he was 'just trying to survive' when he walked out.",
  },
  {
    title: "The greatest over ever bowled",
    image: "/cricket/st-crowd.jpg",
    text: "Wasim Akram's final over of the 1992 World Cup semi-final — five yorkers, five dot balls, and a run-out to clinch Pakistan's place in the final. Commentators still call it the most skilful over ever delivered.",
  },
  {
    title: "The night the world stopped",
    image: "/cricket/st-stadium.jpg",
    text: "On 2 June 1983, Kapil Dev lifted the World Cup at Lord's — 43 years after India's first Test. The streets of Mumbai erupted; a billion people celebrated a game that had been dismissed as a 'gentleman's game'.",
  },
];

export interface Quote {
  text: string;
  author: string;
  role: string;
}

export const QUOTES: Quote[] = [
  { text: "Cricket is a game of glorious uncertainties.", author: "Pele", role: "Football legend" },
  { text: "The game is not about the destination, it's about the journey.", author: "Sachin Tendulkar", role: "Indian batting legend" },
  { text: "I like to be myself — aggressive, positive, and always looking to score.", author: "Viv Richards", role: "West Indies captain" },
  { text: "Cricket is the hardest game to play — it requires more skill, more patience, and more courage than any other.", author: "Sir Donald Bradman", role: "Australian batting great" },
  { text: "You have to believe in yourself when no one else does.", author: "MS Dhoni", role: "Indian captain" },
  { text: "The ball doesn't care who you are — it only cares how you play it.", author: "Jacques Kallis", role: "South African all-rounder" },
];
