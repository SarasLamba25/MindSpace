// Fast, model-independent check for self-harm language. It errs on the side of
// showing help: a false positive only shows a helpline note; a miss would not.
const CRISIS_PATTERNS: RegExp[] = [
  /\bkill(ing)?\s+(my\s*self|myself)\b/i,
  /\bsuicid(e|al)\b/i,
  /\bend(ing)?\s+(my|this)\s+life\b/i,
  /\b(want|wanna|going|plan(ning)?)\s+to\s+die\b/i,
  /\bdon'?t\s+want\s+to\s+(live|be\s+alive|exist)\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bhurt(ing)?\s+(my\s*self|myself)\b/i,
  /\bself[-\s]?harm\b/i,
  /\bcut(ting)?\s+(my\s*self|myself)\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\btake\s+my\s+own\s+life\b/i,
];

export function detectCrisis(text: string): boolean {
  return CRISIS_PATTERNS.some((re) => re.test(text));
}
