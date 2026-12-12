import type { Message, UserProfile, MenstrualCycle } from "../types";
import { sortedCycles } from "./cycle";

export function buildNotes(messages: Message[], profile: UserProfile, companionName: string, companionAvatar: string, period: MenstrualCycle): string {
  const line = "================================================";
  const dash = "------------------------------------------------";
  const entries = messages.filter((m) => m.role === "model" && m.analysis);

  const timeline = entries.length
    ? entries
        .map((m, i) => {
          const a = m.analysis!;
          return `\n[Wellness Entry #${i + 1}]\nSensed Tone: ${a.tone} | Sensed Distress: ${a.distress}% | Openness: ${a.openness}% | Wellbeing Score: ${a.happinessPoints} pts\nCognitive Pattern: ${a.cognitivePattern}\nTheme: ${a.theme}\nPersonal Insight: ${a.insight}\n`;
        })
        .join("")
    : "\n(No wellness markers compiled in this channel yet.)\n";

  const transcript = messages
    .map((m) => `\n[${new Date(m.timestamp).toLocaleString()}] ${m.role === "user" ? profile.name : companionName}:\n${m.text}\n${dash}`)
    .join("");

  return `${line}
MINDSPACE PERSONAL WELLNESS JOURNAL
${line}
Generated Stamp : ${new Date().toLocaleString()}
User Name       : ${profile.name}
Interests       : ${profile.interests.join(", ")}
Companion Guide : ${companionName} (${companionAvatar})
Active Period   : ${period.isActive ? `Logged (Last Start: ${sortedCycles(period.cycles).slice(-1)[0]?.start ?? "not set"})` : "Not currently active"}
${line}

COGNITIVE CLIMATE TIMELINE SUMMARY:
${dash}${timeline}
${line}
CHATS LOG HISTORY TRANSCRIPT:
${line}
${transcript}

${line}
Take care of yourself. You are never alone; there is always support.
${line}
`;
}

export function downloadText(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
