import { CricketTimeline } from "./CricketTimeline";
import { LegendsHall } from "./LegendsHall";
import { WorldCupChronicles } from "./WorldCupChronicles";
import { Rivalries } from "./Rivalries";
import { RecordBreakers } from "./RecordBreakers";
import { LearnCricket } from "./LearnCricket";
import { CricketQuiz } from "./CricketQuiz";
import { DreamXI } from "./DreamXI";
import { StoriesQuotes } from "./StoriesQuotes";

/** All new cricket-experience sections — appended after existing homepage content. */
export function CricketSections() {
  return (
    <>
      <CricketTimeline />
      <LegendsHall />
      <WorldCupChronicles />
      <Rivalries />
      <RecordBreakers />
      <LearnCricket />
      <CricketQuiz />
      <DreamXI />
      <StoriesQuotes />
    </>
  );
}
