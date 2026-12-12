import { GoogleGenAI, Type } from "@google/genai";
import { config, isConfigured } from "./config";
import { SYSTEM_INSTRUCTION, cycleNote } from "./prompt";
import type { Phase } from "../shared/phases";

export interface Analysis {
  tone: string;
  distress: number;
  openness: number;
  theme: string;
  insight: string;
  happinessPoints: number;
  motivation: string;
  cognitivePattern: string;
  interestsClue: string;
}

export interface ChatTurn {
  role: "user" | "model";
  text: string;
}

export const DEFAULT_ANALYSIS: Analysis = {
  tone: "calm",
  distress: 30,
  openness: 70,
  theme: "general check-in",
  insight: "MindSpace is listening attentively to your thoughts.",
  happinessPoints: 50,
  motivation: "Take things one step at a time; you are doing your best.",
  cognitivePattern: "Grounded Reflection",
  interestsClue: "None detected",
};

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    analysis: {
      type: Type.OBJECT,
      properties: {
        tone: { type: Type.STRING },
        distress: { type: Type.NUMBER },
        openness: { type: Type.NUMBER },
        theme: { type: Type.STRING },
        insight: { type: Type.STRING },
        happinessPoints: { type: Type.NUMBER },
        motivation: { type: Type.STRING },
        cognitivePattern: { type: Type.STRING },
        interestsClue: { type: Type.STRING },
      },
      required: ["tone", "distress", "openness", "theme", "insight", "happinessPoints", "motivation", "cognitivePattern", "interestsClue"],
    },
  },
  required: ["reply", "analysis"],
};

let client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  if (!client) {
    if (!isConfigured(config.geminiKey)) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }
    client = new GoogleGenAI({ apiKey: config.geminiKey });
  }
  return client;
}

const clamp = (n: unknown, fallback: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback;
const str = (s: unknown, fallback: string) => (typeof s === "string" && s.trim() ? s.trim() : fallback);

export function normalizeAnalysis(raw: any): Analysis {
  const d = DEFAULT_ANALYSIS;
  return {
    tone: str(raw?.tone, d.tone).toLowerCase(),
    distress: clamp(raw?.distress, d.distress),
    openness: clamp(raw?.openness, d.openness),
    theme: str(raw?.theme, d.theme),
    insight: str(raw?.insight, d.insight),
    happinessPoints: clamp(raw?.happinessPoints, d.happinessPoints),
    motivation: str(raw?.motivation, d.motivation),
    cognitivePattern: str(raw?.cognitivePattern, d.cognitivePattern),
    interestsClue: str(raw?.interestsClue, d.interestsClue),
  };
}

// Parses the model output. Structured output should always be clean JSON, but a
// fenced or plain-text answer must never break the chat.
export function parseModelOutput(rawText: string): { reply: string; analysis: Analysis } {
  const cleaned = rawText.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.reply === "string" && parsed.reply.trim()) {
      return { reply: parsed.reply.trim(), analysis: normalizeAnalysis(parsed.analysis) };
    }
  } catch {
    /* fall through to plain text */
  }
  return { reply: rawText.trim() || "I'm here with you. Tell me more about how you're feeling.", analysis: { ...DEFAULT_ANALYSIS } };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generateChat(history: ChatTurn[], options: { cyclePhase?: Phase } = {}): Promise<{ reply: string; analysis: Analysis; model: string }> {
  const ai = getClient();
  const contents = history.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
  let lastError: unknown = null;

  for (const model of config.models) {
    let delay = 600;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: options.cyclePhase ? SYSTEM_INSTRUCTION + cycleNote(options.cyclePhase) : SYSTEM_INSTRUCTION,
            temperature: 0.7,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
          },
        });
        if (!response?.text) throw new Error("Empty response from Gemini.");
        return { ...parseModelOutput(response.text), model };
      } catch (err: any) {
        lastError = err;
        const status = err?.status ?? err?.error?.code;
        console.warn(`[gemini] ${model} attempt ${attempt + 1} failed (${status ?? "no status"}): ${err?.message ?? err}`);
        // Bad key / bad request will not improve by retrying: move to the next model.
        if (status === 400 || status === 401 || status === 403) break;
        if (attempt < 2) {
          await sleep(delay);
          delay *= 2;
        }
      }
    }
  }
  throw lastError ?? new Error("All Gemini models failed.");
}
