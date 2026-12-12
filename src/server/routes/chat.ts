import { Router } from "express";
import { generateChat, DEFAULT_ANALYSIS, type ChatTurn } from "../gemini";
import { detectCrisis } from "../safety";
import { rateLimit } from "../rateLimit";
import { crisisNote, HELPLINES } from "../../shared/helplines";
import { PHASES, type Phase } from "../../shared/phases";

const MAX_TURNS = 30;
const MAX_TEXT = 2000;

export function parseHistory(body: any): ChatTurn[] | null {
  const raw = body?.chatHistory;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const turns: ChatTurn[] = [];
  for (const item of raw.slice(-MAX_TURNS)) {
    if (!item || (item.role !== "user" && item.role !== "model") || typeof item.text !== "string") return null;
    const text = item.text.trim().slice(0, MAX_TEXT);
    if (text) turns.push({ role: item.role, text });
  }
  // Gemini requires the conversation to start with a user turn and end with one.
  while (turns.length && turns[0].role !== "user") turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== "user") return null;
  return turns;
}

// Only a known phase name is accepted, so nothing else can be smuggled into the prompt.
export function parsePhase(body: any): Phase | undefined {
  return PHASES.find((p) => p === body?.cyclePhase);
}

export const chatRouter = Router();

chatRouter.post("/chat", rateLimit(20, 60_000), async (req, res) => {
  const history = parseHistory(req.body);
  if (!history) {
    return res.status(400).json({ error: "chatHistory must be a non-empty list of messages that ends with a user message." });
  }

  const crisis = detectCrisis(history[history.length - 1].text);

  try {
    const { reply, analysis, model } = await generateChat(history, { cyclePhase: parsePhase(req.body) });
    console.log(`[chat] answered with ${model}${crisis ? " (crisis flagged)" : ""}`);

    if (crisis) {
      analysis.distress = Math.max(analysis.distress, 90);
      const hasNumbers = HELPLINES.some((h) => reply.includes(h.formatted));
      return res.json({ text: hasNumbers ? reply : `${reply}\n\n${crisisNote()}`, analysis, crisis: true });
    }
    res.json({ text: reply, analysis, crisis: false });
  } catch (err: any) {
    console.error("[chat] failed:", err?.message ?? err);
    if (crisis) {
      // Never leave someone who may be in danger with an error message.
      return res.json({
        text: `I'm really glad you told me, and I'm so sorry it feels this heavy right now. You deserve support from a real person tonight.\n\n${crisisNote()}`,
        analysis: { ...DEFAULT_ANALYSIS, tone: "distressed", distress: 95, insight: "Possible crisis language detected; support numbers shown." },
        crisis: true,
      });
    }
    const notConfigured = /not configured/i.test(err?.message ?? "");
    res.status(notConfigured ? 503 : 502).json({
      error: notConfigured
        ? "The AI companion is not configured yet (missing GEMINI_API_KEY)."
        : "MindSpace couldn't reach its AI service just now. Please try again in a moment.",
    });
  }
});
