export const PHASES = ["menstrual", "follicular", "midcycle", "luteal", "premenstrual"] as const;
export type Phase = (typeof PHASES)[number];
