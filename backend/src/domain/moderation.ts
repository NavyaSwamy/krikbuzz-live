const BLOCKED: { pattern: RegExp; reason: string }[] = [
  { pattern: /\bkill yourself\b/i, reason: "Self-harm language is not allowed" },
  { pattern: /\bkys\b/i, reason: "Self-harm language is not allowed" },
  { pattern: /\bmatch[\s-]?fix/i, reason: "Match-fixing talk is blocked" },
  { pattern: /\b(nigger|faggot|chutiya|madarchod|behenchod)\b/i, reason: "Abusive language is blocked" },
];

export interface ModerationDecision {
  allowed: boolean;
  reason: string | null;
}

/** Local safety net used when Gemini is not configured or the request fails. */
export function fallbackModerate(body: string): ModerationDecision {
  const text = body.trim();
  if (!text) return { allowed: false, reason: "Message is empty" };
  if (text.length > 280) return { allowed: false, reason: "Message is longer than 280 characters" };
  const links = text.match(/https?:\/\/|www\./gi) ?? [];
  if (links.length > 2) return { allowed: false, reason: "Too many links" };
  if (/(.)\1{11,}/.test(text)) return { allowed: false, reason: "Message looks like spam" };
  for (const rule of BLOCKED) {
    if (rule.pattern.test(text)) return { allowed: false, reason: rule.reason };
  }
  return { allowed: true, reason: null };
}
