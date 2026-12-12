// Personal cycle logic. Everything here is pure (no storage, no UI) so it can be tested.
// Predictions are estimates for self-care planning, not medical advice or contraception guidance.
import type { CycleEntry, DayLog, Flow, MenstrualCycle, Message } from "../types";
import { PHASES, type Phase } from "../shared/phases";

export type { Phase };

const DAY = 86_400_000;

// ---------- dates (plain YYYY-MM-DD strings, calculated in UTC so time zones never shift a day) ----------
export const parseISO = (iso: string): number => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const toISO = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number): string => toISO(parseISO(iso) + n * DAY);
export const daysBetween = (a: string, b: string): number => Math.round((parseISO(b) - parseISO(a)) / DAY);

const pad = (n: number) => String(n).padStart(2, "0");
// The user's local calendar day (toISOString would give the UTC day, which is wrong for India after midnight).
export const localISO = (d: Date = new Date()): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = localISO;

export function isValidISO(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISO(parseISO(s)) === s;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

// Period Care is an optional feature. People who used it before the option existed keep it.
export const isPeriodCareEnabled = (profileFlag: boolean | undefined, period: Pick<MenstrualCycle, "isActive">): boolean =>
  profileFlag ?? period.isActive;

// ---------- data hygiene / migration ----------
export const DEFAULT_PERIOD: MenstrualCycle = {
  isActive: false,
  cycleLength: 28,
  periodDuration: 5,
  cycles: [],
  logs: {},
  shareWithCompanion: false,
};

const FLOWS: Flow[] = ["none", "spotting", "light", "medium", "heavy"];

function cleanLog(raw: any): DayLog {
  const log: DayLog = { symptoms: [] };
  if (Array.isArray(raw?.symptoms)) log.symptoms = raw.symptoms.filter((s: unknown) => typeof s === "string").slice(0, 12).map((s: string) => s.slice(0, 40));
  if (FLOWS.includes(raw?.flow)) log.flow = raw.flow;
  if (Number.isFinite(raw?.pain)) log.pain = clamp(Math.round(raw.pain), 0, 10);
  if (Number.isFinite(raw?.mood)) log.mood = clamp(Math.round(raw.mood), 1, 5);
  if (Number.isFinite(raw?.energy)) log.energy = clamp(Math.round(raw.energy), 1, 5);
  if (typeof raw?.note === "string" && raw.note.trim()) log.note = raw.note.slice(0, 200);
  return log;
}

export function isEmptyLog(l: DayLog): boolean {
  return !l.flow && l.pain === undefined && l.mood === undefined && l.energy === undefined && l.symptoms.length === 0 && !l.note;
}

export function sortedCycles(cycles: CycleEntry[]): CycleEntry[] {
  const seen = new Set<string>();
  return [...cycles]
    .filter((c) => isValidISO(c.start))
    .sort((a, b) => a.start.localeCompare(b.start))
    .filter((c) => (seen.has(c.start) ? false : (seen.add(c.start), true)));
}

// Turns whatever is in storage (including the older single-date format) into the current shape.
export function normalizePeriod(raw: any, today: string = todayISO()): MenstrualCycle {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PERIOD, cycles: [], logs: {} };

  const cycles: CycleEntry[] = sortedCycles(
    Array.isArray(raw.cycles)
      ? raw.cycles
          .filter((c: any) => c && isValidISO(c.start))
          .map((c: any) => (isValidISO(c.end) && c.end >= c.start ? { start: c.start, end: c.end } : { start: c.start }))
      : []
  );

  const logs: Record<string, DayLog> = {};
  if (raw.logs && typeof raw.logs === "object") {
    for (const [date, value] of Object.entries(raw.logs)) {
      if (isValidISO(date)) {
        const log = cleanLog(value);
        if (!isEmptyLog(log)) logs[date] = log;
      }
    }
  }

  // Older versions stored one "last period" date and a list of today's symptoms.
  if (!cycles.length && raw.isActive && isValidISO(raw.lastDate)) cycles.push({ start: raw.lastDate });
  if (raw.isActive && !raw.logs && Array.isArray(raw.loggedSymptoms) && raw.loggedSymptoms.length) {
    const log = cleanLog({ symptoms: raw.loggedSymptoms });
    if (!isEmptyLog(log)) logs[today] = log;
  }

  return {
    isActive: !!raw.isActive,
    cycleLength: clamp(Math.round(Number(raw.cycleLength)) || 28, 15, 60),
    periodDuration: clamp(Math.round(Number(raw.periodDuration)) || 5, 1, 10),
    cycles,
    logs,
    shareWithCompanion: !!raw.shareWithCompanion,
  };
}

// ---------- editing helpers (return a new object; `error` explains why nothing changed) ----------
export interface EditResult {
  data: MenstrualCycle;
  error?: string;
}

const MAX_PERIOD_DAYS = 10;

export function addCycleStart(data: MenstrualCycle, date: string, today: string = todayISO()): EditResult {
  if (!isValidISO(date)) return { data, error: "That date isn't valid." };
  if (date > today) return { data, error: "A period can't start in the future." };
  const clash = sortedCycles(data.cycles).find((c) => Math.abs(daysBetween(c.start, date)) < MAX_PERIOD_DAYS);
  if (clash) {
    return { data, error: clash.start === date ? "That day is already marked as a period start." : `That's very close to the period you started on ${clash.start}. Remove it first if it was a mistake.` };
  }
  return { data: { ...data, cycles: sortedCycles([...data.cycles, { start: date }]) } };
}

export function endPeriod(data: MenstrualCycle, date: string, today: string = todayISO()): EditResult {
  if (!isValidISO(date) || date > today) return { data, error: "Pick a day that has already happened." };
  const cycles = sortedCycles(data.cycles);
  const idx = cycles.reduce((found, c, i) => (c.start <= date ? i : found), -1);
  if (idx < 0 || daysBetween(cycles[idx].start, date) >= MAX_PERIOD_DAYS) return { data, error: "I couldn't find a period that started within the last 10 days before that date." };
  cycles[idx] = { ...cycles[idx], end: date };
  return { data: { ...data, cycles } };
}

export function removeCycle(data: MenstrualCycle, start: string): MenstrualCycle {
  return { ...data, cycles: data.cycles.filter((c) => c.start !== start) };
}

export function setDayLog(data: MenstrualCycle, date: string, patch: Partial<DayLog>): MenstrualCycle {
  if (!isValidISO(date)) return data;
  const next = cleanLog({ ...(data.logs[date] ?? { symptoms: [] }), ...patch });
  const logs = { ...data.logs };
  if (isEmptyLog(next)) delete logs[date];
  else logs[date] = next;
  return { ...data, logs };
}

// ---------- personal statistics ----------
export type Regularity = "learning" | "regular" | "somewhat irregular" | "irregular";

export interface CycleStats {
  cycleLength: number;
  periodLength: number;
  variability: number; // standard deviation of cycle length, in days
  regularity: Regularity;
  sample: number; // how many cycle lengths this is based on
  personal: boolean; // false while we are still using the defaults
}

export function cycleLengths(cycles: CycleEntry[]): number[] {
  const c = sortedCycles(cycles);
  const out: number[] = [];
  for (let i = 1; i < c.length; i++) out.push(daysBetween(c[i - 1].start, c[i].start));
  return out;
}

export function cycleStats(data: Pick<MenstrualCycle, "cycles" | "cycleLength" | "periodDuration">): CycleStats {
  // Gaps over 60 days usually mean a period was not logged, so they would distort the average.
  const lengths = cycleLengths(data.cycles).filter((n) => n >= 15 && n <= 60).slice(-6);
  const ended = sortedCycles(data.cycles)
    .filter((c) => c.end)
    .map((c) => daysBetween(c.start, c.end!) + 1)
    .filter((n) => n >= 1 && n <= MAX_PERIOD_DAYS)
    .slice(-6);

  const personal = lengths.length >= 2;
  const cycleLength = personal ? Math.round(mean(lengths)) : data.cycleLength;
  const variability = personal ? Math.sqrt(mean(lengths.map((n) => (n - mean(lengths)) ** 2))) : 0;
  const regularity: Regularity = lengths.length < 3 ? "learning" : variability <= 2 ? "regular" : variability <= 4 ? "somewhat irregular" : "irregular";

  return {
    cycleLength,
    periodLength: ended.length ? Math.round(mean(ended)) : data.periodDuration,
    variability,
    regularity,
    sample: lengths.length,
    personal,
  };
}

export interface Prediction {
  nextStart: string;
  earliest: string;
  latest: string;
  daysUntil: number;
  overdueDays: number;
}

export function predictNext(data: MenstrualCycle, today: string = todayISO(), stats: CycleStats = cycleStats(data)): Prediction | null {
  const cycles = sortedCycles(data.cycles);
  if (!cycles.length) return null;
  const last = cycles[cycles.length - 1].start;
  const nextStart = addDays(last, stats.cycleLength);
  const spread = stats.personal ? clamp(Math.ceil(stats.variability), 1, 7) : 3;
  const daysUntil = daysBetween(today, nextStart);
  return { nextStart, earliest: addDays(nextStart, -spread), latest: addDays(nextStart, spread), daysUntil, overdueDays: Math.max(0, -daysUntil) };
}

// ---------- phases ----------
export interface PhaseInfo {
  phase: Phase;
  dayOfCycle: number;
  cycleLength: number;
}

export function phaseOn(data: MenstrualCycle, date: string, stats: CycleStats = cycleStats(data)): PhaseInfo | null {
  const cycles = sortedCycles(data.cycles);
  const idx = cycles.reduce((found, c, i) => (c.start <= date ? i : found), -1);
  if (idx < 0) return null;

  const cycle = cycles[idx];
  const dayOfCycle = daysBetween(cycle.start, date) + 1;

  // For past cycles use how long that cycle really was.
  let cycleLength = stats.cycleLength;
  const next = cycles[idx + 1];
  if (next) {
    const gap = daysBetween(cycle.start, next.start);
    if (gap >= 15 && gap <= 60) cycleLength = gap;
  }
  const periodLength = cycle.end ? clamp(daysBetween(cycle.start, cycle.end) + 1, 1, MAX_PERIOD_DAYS) : stats.periodLength;

  return { phase: phaseForDay(dayOfCycle, cycleLength, periodLength), dayOfCycle, cycleLength };
}

export function phaseForDay(dayOfCycle: number, cycleLength: number, periodLength: number): Phase {
  const ovulationDay = cycleLength - 14; // roughly; used only to describe energy, never fertility
  if (dayOfCycle <= periodLength) return "menstrual";
  if (dayOfCycle > cycleLength - 5) return "premenstrual";
  if (dayOfCycle >= ovulationDay - 2 && dayOfCycle <= ovulationDay + 1) return "midcycle";
  if (dayOfCycle < ovulationDay - 2) return "follicular";
  return "luteal";
}

export const PHASE_INFO: Record<Phase, { label: string; blurb: string; phrase: string; color: string }> = {
  menstrual: { label: "Period days", blurb: "Your body is shedding the uterine lining. Energy is often lower, so go gently.", phrase: "during your period", color: "#e11d48" },
  follicular: { label: "Fresh-start phase", blurb: "After your period, energy and mood usually start climbing.", phrase: "in the week after your period", color: "#d18d37" },
  midcycle: { label: "Mid-cycle", blurb: "Many people feel most energetic and social around now.", phrase: "around mid-cycle", color: "#566e58" },
  luteal: { label: "Slow-down phase", blurb: "Energy often settles. Good for steady routines and early nights.", phrase: "in the second half of your cycle", color: "#7c6fb0" },
  premenstrual: { label: "Pre-period days", blurb: "The days before a period are when mood dips, tiredness and cramps often show up.", phrase: "in the days before your period", color: "#c06c54" },
};

export function phaseAtDate(data: MenstrualCycle, date: string): Phase | null {
  return phaseOn(data, date)?.phase ?? null;
}

// ---------- what the person's own logs show ----------
export interface SymptomPattern {
  symptom: string;
  phase: Phase;
  count: number; // times it was logged in that phase
  total: number; // times it was logged at all
}

export function symptomPatterns(data: MenstrualCycle, stats: CycleStats = cycleStats(data)): SymptomPattern[] {
  const tally = new Map<string, Record<Phase, number>>();
  for (const [date, log] of Object.entries(data.logs)) {
    const info = phaseOn(data, date, stats);
    if (!info) continue;
    for (const symptom of log.symptoms) {
      const row = tally.get(symptom) ?? ({ menstrual: 0, follicular: 0, midcycle: 0, luteal: 0, premenstrual: 0 } as Record<Phase, number>);
      row[info.phase]++;
      tally.set(symptom, row);
    }
  }
  const out: SymptomPattern[] = [];
  for (const [symptom, row] of tally) {
    const total = PHASES.reduce((a, p) => a + row[p], 0);
    if (total < 3) continue;
    const top = PHASES.reduce((best, p) => (row[p] > row[best] ? p : best), PHASES[0]);
    if (row[top] / total >= 0.5) out.push({ symptom, phase: top, count: row[top], total });
  }
  return out.sort((a, b) => b.total - a.total).slice(0, 4);
}

export interface MoodLink {
  byPhase: Partial<Record<Phase, { avg: number; n: number }>>;
  insight?: string;
}

// Links the AI-scored distress from chat check-ins to the cycle phase they happened in.
export function moodByPhase(data: MenstrualCycle, messages: Message[], stats: CycleStats = cycleStats(data)): MoodLink {
  const buckets: Record<string, number[]> = {};
  for (const m of messages) {
    if (m.role !== "model" || !m.analysis) continue;
    const info = phaseOn(data, localISO(new Date(m.timestamp)), stats);
    if (!info) continue;
    (buckets[info.phase] ??= []).push(m.analysis.distress);
  }
  const byPhase: MoodLink["byPhase"] = {};
  for (const p of PHASES) if (buckets[p]?.length) byPhase[p] = { avg: Math.round(mean(buckets[p])), n: buckets[p].length };

  let insight: string | undefined;
  let best: { phase: Phase; diff: number; avg: number; rest: number } | null = null;
  for (const p of PHASES) {
    const here = byPhase[p];
    if (!here || here.n < 3) continue;
    const others = PHASES.filter((q) => q !== p).flatMap((q) => buckets[q] ?? []);
    if (others.length < 3) continue;
    const rest = mean(others);
    const diff = here.avg - rest;
    if (diff >= 10 && (!best || diff > best.diff)) best = { phase: p, diff, avg: here.avg, rest: Math.round(rest) };
  }
  if (best) insight = `Your chat check-ins tend to show more stress ${PHASE_INFO[best.phase].phrase} (about ${best.avg}/100, compared with ${best.rest} the rest of the time).`;
  return { byPhase, insight };
}

// Gentle "worth mentioning to a doctor" notes. These are prompts to ask, never a diagnosis.
export function healthFlags(data: MenstrualCycle, today: string = todayISO()): string[] {
  const flags: string[] = [];
  const cycles = sortedCycles(data.cycles);
  const recent = cycleLengths(cycles).slice(-3);

  if (recent.length === 3 && recent.every((n) => n < 21)) flags.push("Your last three cycles were shorter than 21 days. If that's new for you, it's worth mentioning to a doctor.");
  if (recent.length === 3 && recent.every((n) => n > 38)) flags.push("Your last three cycles were longer than 38 days. If that's new for you, it's worth mentioning to a doctor.");

  const lastEnded = [...cycles].reverse().find((c) => c.end);
  if (lastEnded && daysBetween(lastEnded.start, lastEnded.end!) + 1 > 7) flags.push("Your last period lasted more than 7 days. If this keeps happening, please check in with a doctor.");

  const painDays = Object.entries(data.logs).filter(([d, l]) => (l.pain ?? 0) >= 8 && daysBetween(d, today) >= 0 && daysBetween(d, today) <= 14);
  if (painDays.length >= 2) flags.push("You logged severe pain (8 or more) on several days recently. Pain that stops you doing normal things deserves a doctor's attention. You don't have to put up with it.");

  const last = cycles[cycles.length - 1];
  if (last && daysBetween(last.start, today) > 90) flags.push("It has been over 3 months since your last logged period. If you simply haven't been logging, add it above. If not, please talk to a doctor.");

  return flags;
}
