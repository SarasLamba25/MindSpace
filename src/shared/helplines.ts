export interface Helpline {
  name: string;
  number: string; // digits only, used for tel: links and copying
  formatted: string;
}

// Single source of truth for crisis numbers, used by both server and UI.
// Verify these periodically; helpline numbers change.
export const HELPLINES: Helpline[] = [
  { name: "iCall (TISS)", number: "9152987821", formatted: "9152987821" },
  { name: "Vandrevala Foundation", number: "18602662345", formatted: "1860-2662-345" },
  { name: "Tele MANAS (Govt of India)", number: "14416", formatted: "14416" },
];

export const CRISIS_CLOSING = "Please know that you are not alone, and help is available.";

export function crisisNote(): string {
  const lines = HELPLINES.map((h) => `${h.name}: ${h.formatted}`).join(" · ");
  return `If you are in immediate danger, please call your local emergency number. You can also talk to someone right now — ${lines}. ${CRISIS_CLOSING}`;
}
