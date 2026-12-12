import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addCycleStart, addDays, cycleStats, daysBetween, endPeriod, healthFlags, isValidISO, localISO, moodByPhase,
  isPeriodCareEnabled, normalizePeriod, phaseOn, predictNext, removeCycle, setDayLog, symptomPatterns, DEFAULT_PERIOD,
} from "../src/lib/cycle";
import { getCareTips } from "../src/lib/periodCare";
import type { MenstrualCycle, Message } from "../src/types";

const make = (starts: string[], extra: Partial<MenstrualCycle> = {}): MenstrualCycle => ({
  ...DEFAULT_PERIOD, isActive: true, cycles: starts.map((start) => ({ start })), logs: {}, ...extra,
});

test("date helpers work across month and leap-year boundaries", () => {
  assert.equal(addDays("2026-02-27", 3), "2026-03-02");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(daysBetween("2026-12-01", "2027-01-01"), 31);
  assert.ok(isValidISO("2026-12-13"));
  assert.ok(!isValidISO("2026-02-30"));
  assert.ok(!isValidISO("13-12-2026"));
});

test("localISO uses the local calendar day, not UTC", () => {
  assert.equal(localISO(new Date(2026, 11, 13, 2, 9)), "2026-12-13");
});

test("uses defaults until two cycle lengths are known, then learns", () => {
  const none = cycleStats(make(["2026-10-01"]));
  assert.equal(none.personal, false);
  assert.equal(none.cycleLength, 28);

  const s = cycleStats(make(["2026-08-01", "2026-08-31", "2026-09-30", "2026-10-30"]));
  assert.equal(s.cycleLength, 30);
  assert.equal(s.regularity, "regular");
  assert.equal(s.personal, true);
});

test("irregular cycles are detected and widen the prediction window", () => {
  const data = make(["2026-05-01", "2026-05-25", "2026-06-30", "2026-07-22", "2026-08-30"]);
  const s = cycleStats(data);
  assert.ok(["somewhat irregular", "irregular"].includes(s.regularity));
  const p = predictNext(data, "2026-09-05", s)!;
  assert.ok(daysBetween(p.earliest, p.latest) >= 4);
});

test("a long unlogged gap does not corrupt the average", () => {
  const s = cycleStats(make(["2026-01-01", "2026-01-29", "2026-02-26", "2026-06-20", "2026-07-18"]));
  assert.equal(s.cycleLength, 28);
});

test("period length is learned from ended periods", () => {
  const data: MenstrualCycle = { ...make(["2026-09-01", "2026-09-29"]), cycles: [{ start: "2026-09-01", end: "2026-09-04" }, { start: "2026-09-29", end: "2026-10-02" }] };
  assert.equal(cycleStats(data).periodLength, 4);
});

test("prediction, countdown and overdue days", () => {
  const data = make(["2026-10-01", "2026-10-29"]);
  const p = predictNext(data, "2026-11-20")!;
  assert.equal(p.nextStart, "2026-11-26");
  assert.equal(p.daysUntil, 6);
  assert.equal(predictNext(data, "2026-11-30")!.overdueDays, 4);
  assert.equal(predictNext(make([]), "2026-11-20"), null);
});

test("phases follow the cycle", () => {
  const data = make(["2026-10-01", "2026-10-29"]);
  const phase = (d: string) => phaseOn(data, d)!.phase;
  assert.equal(phase("2026-10-29"), "menstrual");
  assert.equal(phase("2026-11-02"), "menstrual");
  assert.equal(phase("2026-11-05"), "follicular");
  assert.equal(phase("2026-11-10"), "midcycle");
  assert.equal(phase("2026-11-16"), "luteal");
  assert.equal(phase("2026-11-24"), "premenstrual");
  assert.equal(phaseOn(data, "2026-09-01"), null);
});

test("past cycles use their real length for phases", () => {
  const data = make(["2026-10-01", "2026-11-05"]); // a 35-day cycle
  assert.equal(phaseOn(data, "2026-11-02")!.phase, "premenstrual");
  assert.equal(phaseOn(data, "2026-10-20")!.phase, "midcycle");
  assert.equal(phaseOn(data, "2026-10-27")!.phase, "luteal");
});

test("adding and ending periods is validated", () => {
  let data = make(["2026-10-01"]);
  assert.ok(addCycleStart(data, "2026-10-05", "2026-12-13").error);
  assert.ok(addCycleStart(data, "2026-10-01", "2026-12-13").error);
  assert.ok(addCycleStart(data, "2027-01-01", "2026-12-13").error);
  assert.ok(addCycleStart(data, "2026-02-30", "2026-12-13").error);
  const added = addCycleStart(data, "2026-10-29", "2026-12-13");
  assert.equal(added.error, undefined);
  data = added.data;
  assert.equal(data.cycles.length, 2);
  const ended = endPeriod(data, "2026-11-02", "2026-12-13");
  assert.equal(ended.data.cycles[1].end, "2026-11-02");
  assert.ok(endPeriod(data, "2026-12-01", "2026-12-13").error);
  assert.equal(removeCycle(data, "2026-10-01").cycles.length, 1);
});

test("day logs merge, clamp and clean up when emptied", () => {
  let d = make(["2026-10-01"]);
  d = setDayLog(d, "2026-10-02", { flow: "heavy", pain: 14, symptoms: ["Cramps ⚡"] });
  assert.equal(d.logs["2026-10-02"].pain, 10);
  d = setDayLog(d, "2026-10-02", { mood: 2 });
  assert.equal(d.logs["2026-10-02"].flow, "heavy");
  d = setDayLog(d, "2026-10-02", { flow: undefined, pain: undefined, mood: undefined, symptoms: [] });
  assert.equal(d.logs["2026-10-02"], undefined);
});

test("old saved data is migrated, and junk is ignored", () => {
  const old = { isActive: true, lastDate: "2026-12-01", cycleLength: 30, periodDuration: 4, loggedSymptoms: ["Fatigue 🔋"] };
  const m = normalizePeriod(old, "2026-12-10");
  assert.deepEqual(m.cycles, [{ start: "2026-12-01" }]);
  assert.deepEqual(m.logs["2026-12-10"].symptoms, ["Fatigue 🔋"]);
  assert.equal(m.cycleLength, 30);
  assert.equal(normalizePeriod(null).cycles.length, 0);
  assert.equal(normalizePeriod({ isActive: false, lastDate: "2026-12-01" }).cycles.length, 0);
  const junk = normalizePeriod({ cycles: [{ start: "nope" }, { start: "2026-05-01", end: "2026-04-01" }], logs: { bad: {}, "2026-05-02": { pain: 99, symptoms: [1, "ok"] } }, cycleLength: 9000 });
  assert.deepEqual(junk.cycles, [{ start: "2026-05-01" }]);
  assert.equal(junk.logs["2026-05-02"].pain, 10);
  assert.deepEqual(junk.logs["2026-05-02"].symptoms, ["ok"]);
  assert.equal(junk.cycleLength, 60);
});

test("symptom patterns need repeat evidence", () => {
  let d = make(["2026-09-01", "2026-09-29", "2026-10-27"]);
  for (const day of ["2026-09-01", "2026-09-29", "2026-10-27"]) d = setDayLog(d, day, { symptoms: ["Cramps ⚡"] });
  d = setDayLog(d, "2026-10-10", { symptoms: ["Headache 💆‍♀️"] });
  const p = symptomPatterns(d);
  assert.equal(p.length, 1);
  assert.equal(p[0].symptom, "Cramps ⚡");
  assert.equal(p[0].phase, "menstrual");
});

test("stress-by-phase insight only appears with enough data", () => {
  const data = make(["2026-10-01", "2026-10-29"]);
  const msg = (date: string, distress: number): Message => ({ id: date + distress, role: "model", text: "x", timestamp: new Date(date + "T12:00:00").toISOString(), analysis: { tone: "x", distress, openness: 50, theme: "", insight: "", happinessPoints: 50, motivation: "", cognitivePattern: "", interestsClue: "" } });
  const few = moodByPhase(data, [msg("2026-11-24", 80)]);
  assert.equal(few.insight, undefined);
  const msgs = [msg("2026-11-23", 80), msg("2026-11-24", 85), msg("2026-11-25", 78), msg("2026-11-08", 30), msg("2026-11-09", 35), msg("2026-11-10", 28), msg("2026-11-11", 32)];
  const many = moodByPhase(data, msgs);
  assert.match(many.insight!, /in the days before your period/);
});

test("health notes are gentle, specific, and quiet when all is well", () => {
  assert.deepEqual(healthFlags(make(["2026-09-01", "2026-09-29", "2026-10-27"]), "2026-11-05"), []);
  const short = healthFlags(make(["2026-08-01", "2026-08-18", "2026-09-05", "2026-09-22"]), "2026-09-25");
  assert.ok(short.some((f) => /shorter than 21/.test(f)));
  assert.ok(healthFlags(make(["2026-06-01"]), "2026-12-01").some((f) => /3 months/.test(f)));
  let pain = make(["2026-12-01"]);
  pain = setDayLog(setDayLog(pain, "2026-12-10", { pain: 9 }), "2026-12-12", { pain: 8 });
  assert.ok(healthFlags(pain, "2026-12-13").some((f) => /severe pain/.test(f)));
  assert.ok(healthFlags({ ...make(["2026-10-01"]), cycles: [{ start: "2026-10-01", end: "2026-10-09" }] }, "2026-10-15").some((f) => /more than 7 days/.test(f)));
});

test("care tips respond to symptoms, phase, interests and warn on strong pain", () => {
  const tips = getCareTips({ phase: "premenstrual", daysUntil: 2, symptoms: ["Cramps ⚡"], pain: 8, interests: ["Yoga", "Music"], distress: 75 });
  const titles = tips.map((t) => t.title).join("|");
  assert.match(titles, /Strong pain/);
  assert.match(titles, /may start in 2 days/);
  assert.match(titles, /Warmth first/);
  assert.match(titles, /partly your cycle/);
  assert.ok(tips.length <= 5);
  assert.ok(getCareTips({ phase: null, daysUntil: null, symptoms: [], interests: [] }).length === 0);
});

test("Period Care is optional: off by default, explicit choice wins, earlier users keep it", () => {
  assert.equal(isPeriodCareEnabled(undefined, DEFAULT_PERIOD), false);
  assert.equal(isPeriodCareEnabled(true, DEFAULT_PERIOD), true);
  assert.equal(isPeriodCareEnabled(false, { isActive: true }), false);
  assert.equal(isPeriodCareEnabled(undefined, { isActive: true }), true);
});
