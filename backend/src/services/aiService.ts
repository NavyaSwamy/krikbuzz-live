import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { matchSnapshot, getMatchByIdOrSlugOrThrow } from "./matchService.js";
import { broadcastAi } from "../ws/hub.js";
import { fallbackModerate } from "../domain/moderation.js";
import { logActivity } from "./activityService.js";

/**
 * AI service layer. Every public function degrades gracefully:
 * if GEMINI_API_KEY is missing or the API errors, a deterministic fallback is used
 * and the response is tagged with `source: "fallback"`.
 */

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent`;

async function gemini(prompt: string, system?: string): Promise<string | null> {
  if (!config.geminiKey) return null;
  try {
    const res = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": config.geminiKey },
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 220 },
      }),
    });
    if (!res.ok) {
      console.warn(`[ai] Gemini HTTP ${res.status}`);
      return null;
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    return text || null;
  } catch (error) {
    console.warn("[ai] Gemini request failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

function matchContext(matchId: string) {
  return getMatchByIdOrSlugOrThrow(matchId)
    .then(async (match) => {
      if (!match) return null;
      const snap = await matchSnapshot(match);
      const inn = snap.innings[0];
      const inn2 = snap.innings[1];
      const current = inn2 ?? inn;
      // Structured facts only — the AI must never invent statistics.
      const topScorer = current?.batsmen?.length
        ? [...current.batsmen].sort((a, b) => b.runs - a.runs)[0]
        : null;
      const lastOver = current?.overSummaries?.[current.overSummaries.length - 1];
      const bestBowler = current?.bowlers?.length
        ? [...current.bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0]
        : null;
      return {
        title: match.title,
        teams: `${match.teamAName} vs ${match.teamBName}`,
        status: match.status,
        score: inn ? `${inn.battingName} ${inn.runs}/${inn.wickets} (${inn.overs})` : "yet to start",
        chase: inn2 ? `${inn2.battingName} ${inn2.runs}/${inn2.wickets} (${inn2.overs})` : null,
        target: match.target,
        result: match.resultText,
        currentRunRate: current?.runRate ?? null,
        requiredRunRate: snap.requiredRate ?? null,
        batting: current?.battingName ?? null,
        bowling: current?.bowlingName ?? null,
        striker: current?.striker ?? null,
        nonStriker: current?.nonStriker ?? null,
        bowler: current?.bowler ?? null,
        batsmen: current?.batsmen?.map((b) => `${b.name}: ${b.runs} off ${b.balls}${b.out ? " (out)" : ""}`) ?? [],
        topScorer: topScorer ? `${topScorer.name}: ${topScorer.runs} runs` : null,
        bestBowler: bestBowler ? `${bestBowler.name}: ${bestBowler.wickets}/${bestBowler.runs}` : null,
        wicketsFallen: current?.wickets ?? null,
        lastOverRuns: lastOver?.runs ?? null,
        oversPlayed: current?.overs ?? null,
      };
    });
}

/** AI colour commentary for a single ball. Stored in AiCommentary and broadcast. */
export async function generateBallCommentary(matchId: string, sequence: number): Promise<void> {
  const ball = await prisma.ball.findFirst({ where: { matchId, sequence } });
  if (!ball) return;
  const ctx = await matchContext(matchId);
  if (!ctx) return;

  const prompt = `Match: ${ctx.teams} (${ctx.title}). Score: ${ctx.score}${ctx.chase ? ` | Chase: ${ctx.chase}` : ""}${ctx.target ? ` | Target ${ctx.target}` : ""}.
Ball ${sequence}: over ${ball.overNumber}.${ball.ballInOver}, ${ball.batsman} faced ${ball.bowler}, result ${ball.totalRuns} run(s)${ball.wicket ? `, WICKET (${ball.dismissal})` : ""}${ball.extraType !== "NONE" ? `, extra: ${ball.extraType}` : ""}.
Engine commentary: "${ball.commentary}"
Write ONE punchy 1-2 sentence AI commentary line for a cricket broadcast. Use ONLY the facts above — never invent events, scores or statistics. No scores repetition, no markdown.`;

  const text = await gemini(prompt, "You are a crisp cricket commentator for KRIKBUZZ LIVE.");
  const finalText = text ?? ball.commentary;
  const source = text ? "gemini" : "engine";
  await prisma.aiCommentary.create({ data: { matchId, sequence, kind: "ball", text: finalText, source } });
  broadcastAi(matchId, { kind: "ball_commentary", sequence, text: finalText, source });
}

export function queueAiBallCommentary(matchId: string, sequence: number) {
  // Fire-and-forget; failures are already handled inside generateBallCommentary.
  if (!config.geminiKey && !config.syncAi) return;
  void generateBallCommentary(matchId, sequence).catch((error) =>
    console.warn("[ai] ball commentary failed:", error instanceof Error ? error.message : error),
  );
}

export async function generateInningsSummary(matchId: string, summary: string): Promise<void> {
  const ctx = await matchContext(matchId);
  const prompt = `Match: ${ctx?.teams ?? ""}. Event: ${summary}. Write a 2-3 sentence analytical summary for fans (run rate, momentum, key performers if inferable). No markdown.`;
  const text = await gemini(prompt, "You are a cricket analyst for KRIKBUZZ LIVE.");
  await prisma.aiCommentary.create({
    data: { matchId, kind: "summary", text: text ?? summary, source: text ? "gemini" : "engine" },
  });
  broadcastAi(matchId, { kind: "summary", text: text ?? summary, source: text ? "gemini" : "engine" });
}

export function queueAiInningsSummary(matchId: string, summary: string) {
  if (!config.geminiKey && !config.syncAi) return;
  void generateInningsSummary(matchId, summary).catch(() => undefined);
}

const CRICKET_TOPIC = /cricket|match|score|runs?|wickets?|overs?|bat|bowl|innings|teams?|players?|run ?rate|target|chase|boundar|sixes?|fours?|toss|venue|stadium|cheer|fantasy|predict|leaderboard|dot ball|maiden|strike|wicket|catch|lbw|stump|six|four/i;

/** Ask-the-Match assistant. Always returns an answer (fallback if Gemini is down). */
export async function askMatch(matchId: string, question: string, userId?: string): Promise<{ answer: string; source: string }> {
  const safeQuestion = question.trim().slice(0, 500);
  const ctx = await matchContext(matchId);
  if (!ctx) return { answer: "This match could not be found.", source: "fallback" };
  logActivity({ userId, matchId, type: "ask_match", meta: { question: safeQuestion.slice(0, 120) } });

  // Off-topic guard: never let unrelated questions produce invented cricket facts.
  if (!CRICKET_TOPIC.test(safeQuestion)) {
    return {
      answer: "I can only answer questions about this match — try asking about the score, the batsmen, the bowler, or the last over.",
      source: "fallback",
    };
  }

  const fallback =
    "Based on the stored match data: " +
    ctx.teams +
    " — " +
    ctx.score +
    (ctx.chase ? ", chase " + ctx.chase : "") +
    (ctx.target ? ", target " + ctx.target : "") +
    (ctx.result ? ". Result: " + ctx.result : "") +
    ". I don't have enough data for that specific question.";

  const prompt = `You are the KRIKBUZZ LIVE match assistant. Answer the fan's question using ONLY the structured match data below. If the data does not contain the answer, say clearly that the information is unavailable — never invent statistics, players or events. Keep it to 1-3 sentences, no markdown.
Match data: ${JSON.stringify(ctx)}
Question: ${safeQuestion}`;
  const text = await gemini(prompt, "You are a helpful cricket analytics assistant. You only use provided data.");
  return text ? { answer: text, source: "gemini" } : { answer: fallback, source: "fallback" };
}

export interface ModerationResult {
  allowed: boolean;
  reason: string | null;
  source: string;
}

/** Chat moderation: Gemini first, deterministic fallback otherwise. */
export async function moderateChat(body: string): Promise<ModerationResult> {
  const local = fallbackModerate(body);
  if (!local.allowed) return { ...local, source: "fallback" };
  if (!config.geminiKey) return { ...local, source: "fallback" };

  const prompt = `Moderate this live cricket chat message. Reply with exactly one word: ALLOW or REJECT. Reject only for abuse, hate speech, spam, self-harm, match-fixing, or sexual content. Message: """${body.slice(0, 280)}"""`;
  const text = await gemini(prompt, "You are a strict but fair chat moderator.");
  if (!text) return { ...local, source: "fallback" };
  if (/^ALLOW/i.test(text.trim())) return { allowed: true, reason: null, source: "gemini" };
  return { allowed: false, reason: "Rejected by AI moderation", source: "gemini" };
}
