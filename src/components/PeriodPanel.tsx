import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, Calendar, Heart, Lightbulb, Lock, Sparkles, Trash2, X } from "lucide-react";
import type { DayLog, MenstrualCycle, Message } from "../types";
import {
  DEFAULT_PERIOD, PHASE_INFO, addCycleStart, addDays, cycleStats, daysBetween, endPeriod, healthFlags, moodByPhase,
  parseISO, phaseForDay, phaseOn, predictNext, removeCycle, setDayLog, sortedCycles, symptomPatterns, todayISO,
} from "../lib/cycle";
import { getCareTips } from "../lib/periodCare";
import CycleCalendar from "./period/CycleCalendar";
import DayLogForm from "./period/DayLogForm";

interface Props {
  data: MenstrualCycle;
  onChange: (next: MenstrualCycle) => void;
  messages: Message[];
  interests: string[];
}

const fmt = (iso: string) => new Date(parseISO(iso)).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const card = "p-4 rounded-2xl bg-violet-950/5 border border-violet-900/10";
const heading = "text-[10px] font-mono uppercase tracking-wider text-sage-green font-bold";

export default function PeriodPanel({ data, onChange, messages, interests }: Props) {
  const today = todayISO();
  const [selected, setSelected] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [backfill, setBackfill] = useState("");

  const stats = useMemo(() => cycleStats(data), [data]);
  const prediction = useMemo(() => predictNext(data, today, stats), [data, today, stats]);
  const phase = useMemo(() => phaseOn(data, today, stats), [data, today, stats]);
  const patterns = useMemo(() => symptomPatterns(data, stats), [data, stats]);
  const mood = useMemo(() => moodByPhase(data, messages, stats), [data, messages, stats]);
  const flags = useMemo(() => healthFlags(data, today), [data, today]);
  const cycles = sortedCycles(data.cycles);
  const latest = cycles[cycles.length - 1];
  const ongoing = !!latest && !latest.end && daysBetween(latest.start, today) < 10;

  const todayLog: DayLog = data.logs[today] ?? { symptoms: [] };
  const lastDistress = [...messages].reverse().find((m) => m.role === "model" && m.analysis)?.analysis?.distress;
  const tips = useMemo(
    () => getCareTips({ phase: phase?.phase ?? null, daysUntil: prediction?.daysUntil ?? null, symptoms: todayLog.symptoms, pain: todayLog.pain, interests, distress: lastDistress }),
    [phase, prediction, todayLog.symptoms, todayLog.pain, interests, lastDistress]
  );

  const apply = (r: { data: MenstrualCycle; error?: string }) => {
    setError(r.error ?? null);
    if (!r.error) onChange(r.data);
  };

  const selectedLog: DayLog = data.logs[selected] ?? { symptoms: [] };
  const insidePeriod = cycles.some((c) => selected >= c.start && daysBetween(c.start, selected) < 10 && (!c.end || selected <= c.end));

  return (
    <motion.div key="period-tab" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="p-5 rounded-3xl wellness-glass border-violet-500/15 flex flex-col gap-5">
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <Calendar className="w-4 h-4 text-cyan-400" />
          <h3 className="font-serif text-base font-semibold text-dark-charcoal">Period Care, made personal</h3>
        </div>
        <p className="text-xs text-dark-charcoal/60">Learns your own rhythm from what you log, then tailors predictions, tips and insights to you.</p>
      </div>

      <div className={`${card} flex items-center justify-between`}>
        <div>
          <span className="text-xs font-semibold block">Turn on Period Care</span>
          <span className="text-[10px] text-dark-charcoal/50">Everything stays on this device unless you choose Google Sheets sync</span>
        </div>
        <button
          id="btn-period-active-toggle"
          onClick={() => onChange({ ...data, isActive: !data.isActive })}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${data.isActive ? "bg-rose-500 text-white shadow-sm" : "bg-violet-900/10 text-dark-charcoal/80 border border-violet-700/30"}`}
        >
          {data.isActive ? "On" : "Off"}
        </button>
      </div>

      {!data.isActive && (
        <div className={`${card} text-center text-xs text-dark-charcoal/50 italic leading-relaxed flex flex-col items-center gap-2`}>
          <Lock className="w-4 h-4" />
          Private by design. Turn it on to log your cycle and get predictions that learn from you.
        </div>
      )}

      {data.isActive && (
        <>
          {/* Where am I now */}
          {!latest ? (
            <div className={`${card} space-y-3`}>
              <span className="text-xs font-semibold block">When did your last period start?</span>
              <p className="text-[11px] text-dark-charcoal/60">An estimate is fine. You can add earlier periods later and predictions will get more accurate.</p>
              <div className="flex gap-2">
                <input type="date" id="inp-period-last-date" max={today} value={backfill} onChange={(e) => setBackfill(e.target.value)} className="flex-1 p-2 text-xs bg-violet-950/5 border border-violet-900/15 rounded-lg outline-none" />
                <button disabled={!backfill} onClick={() => apply(addCycleStart(data, backfill))} className="px-3 py-2 bg-rose-500 text-white text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer">Save</button>
              </div>
              <button onClick={() => apply(addCycleStart(data, today))} className="text-[11px] font-semibold text-rose-700 underline cursor-pointer">It started today</button>
            </div>
          ) : (
            <div className={`${card} space-y-3`} data-testid="period-status">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold text-white" style={{ background: phase ? PHASE_INFO[phase.phase].color : "#999" }}>
                  {phase ? PHASE_INFO[phase.phase].label : "Tracking"}
                </span>
                {phase && <span className="text-[11px] font-mono text-dark-charcoal/60">Day {phase.dayOfCycle} of about {stats.cycleLength}</span>}
              </div>
              {phase && <p className="text-xs text-dark-charcoal/75 leading-relaxed">{PHASE_INFO[phase.phase].blurb}</p>}

              {/* phase bar */}
              <div className="flex h-2 rounded-full overflow-hidden" aria-hidden>
                {Array.from({ length: stats.cycleLength }, (_, i) => (
                  <span key={i} className="flex-1" style={{ background: PHASE_INFO[phaseForDay(i + 1, stats.cycleLength, stats.periodLength)].color, opacity: phase && i + 1 === phase.dayOfCycle ? 1 : 0.35, outline: phase && i + 1 === phase.dayOfCycle ? "2px solid #1E1B18" : "none" }} />
                ))}
              </div>

              {prediction && (
                <div className="text-xs leading-relaxed">
                  {prediction.overdueDays > 0 ? (
                    <span className="font-semibold text-rose-700">Your period is about {prediction.overdueDays} day{prediction.overdueDays === 1 ? "" : "s"} later than usual. That happens, especially with stress or sleep changes.</span>
                  ) : (
                    <>
                      <span className="font-semibold">Next period around {fmt(prediction.nextStart)}</span>
                      <span className="text-dark-charcoal/60"> (likely {fmt(prediction.earliest)} to {fmt(prediction.latest)}) · {prediction.daysUntil === 0 ? "today" : `in ${prediction.daysUntil} day${prediction.daysUntil === 1 ? "" : "s"}`}</span>
                    </>
                  )}
                </div>
              )}

              <p className="text-[11px] text-dark-charcoal/55 leading-relaxed">
                {stats.personal
                  ? `Based on your last ${stats.sample} cycle${stats.sample === 1 ? "" : "s"}: about ${stats.cycleLength} days, ${stats.regularity === "learning" ? "still learning how regular you are" : stats.regularity}.`
                  : "Using a standard 28-day guess for now. Log one more period start and predictions become personal to you."}
              </p>

              <div className="flex flex-wrap gap-2">
                <button onClick={() => apply(addCycleStart(data, today))} className="px-3 py-1.5 bg-rose-500 text-white text-xs font-semibold rounded-full cursor-pointer">My period started today</button>
                {ongoing && <button onClick={() => apply(endPeriod(data, today))} className="px-3 py-1.5 bg-violet-900/10 border border-violet-900/15 text-xs font-semibold rounded-full cursor-pointer">My period ended today</button>}
              </div>
            </div>
          )}
          {error && <div role="alert" className="text-[11px] text-red-700 bg-red-500/10 border border-red-900/10 rounded-xl p-2.5">{error}</div>}

          {/* Calendar + daily log */}
          <CycleCalendar data={data} stats={stats} prediction={prediction} today={today} selected={selected} onSelect={(d) => setSelected(d)} />
          <DayLogForm
            date={selected}
            label={selected === today ? "today" : fmt(selected)}
            log={selectedLog}
            canMarkStart={!insidePeriod}
            onChange={(patch) => onChange(setDayLog(data, selected, patch))}
            onMarkStart={() => apply(addCycleStart(data, selected))}
          />

          {/* Care tips */}
          {tips.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-rose-500">
                <Heart className="w-4 h-4 fill-rose-400/20" />
                <span className={heading}>Care for you, today</span>
              </div>
              {tips.map((t) => (
                <div key={t.title} className={`${card} ${t.tag === "Please note" ? "!border-amber-500/40 !bg-amber-500/10" : ""}`}>
                  <span className="text-[9px] font-mono uppercase tracking-wider text-rose-600 font-bold">{t.tag}</span>
                  <h4 className="text-xs font-serif font-bold mt-0.5">{t.title}</h4>
                  <p className="text-[11px] text-dark-charcoal/75 leading-relaxed mt-1">{t.desc}</p>
                </div>
              ))}
            </div>
          )}

          {/* Personal insights */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-cyan-600">
              <Sparkles className="w-4 h-4" />
              <span className={heading}>What your data shows</span>
            </div>
            {patterns.length === 0 && !mood.insight ? (
              <p className={`${card} text-[11px] text-dark-charcoal/55 leading-relaxed`}>
                Keep logging for a couple of cycles and patterns will appear here, like when your cramps usually show up, or whether your stress rises before your period.
              </p>
            ) : (
              <ul className={`${card} text-[11px] text-dark-charcoal/80 leading-relaxed space-y-1.5 list-disc pl-8`}>
                {patterns.map((p) => (
                  <li key={p.symptom}>
                    <b>{p.symptom.replace(/\s\S+$/, "")}</b> shows up mostly {PHASE_INFO[p.phase].phrase} ({p.count} of {p.total} times logged).
                  </li>
                ))}
                {mood.insight && (
                  <li className="flex gap-1.5"><Lightbulb className="w-3 h-3 mt-0.5 shrink-0 text-amber-500 -ml-4" />{mood.insight}</li>
                )}
              </ul>
            )}
            {flags.map((f) => (
              <div key={f} className="flex gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-600/25 text-[11px] text-dark-charcoal/85 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{f}</span>
              </div>
            ))}
          </div>

          {/* History */}
          {cycles.length > 0 && (
            <div className="space-y-1.5">
              <span className={heading}>Your logged periods</span>
              <ul className="text-[11px] text-dark-charcoal/75 space-y-1">
                {[...cycles].reverse().slice(0, 6).map((c) => (
                  <li key={c.start} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-violet-950/5 border border-violet-900/10">
                    <span>{fmt(c.start)}{c.end ? ` to ${fmt(c.end)} (${daysBetween(c.start, c.end) + 1} days)` : c === latest && ongoing ? " (ongoing)" : " (end date not logged)"}</span>
                    <button aria-label={`Remove period starting ${c.start}`} onClick={() => onChange(removeCycle(data, c.start))} className="p-1 rounded hover:bg-red-500/10 text-dark-charcoal/50 hover:text-red-600 cursor-pointer"><X className="w-3 h-3" /></button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2 pt-1">
                <input type="date" max={today} value={backfill} onChange={(e) => setBackfill(e.target.value)} aria-label="Add an earlier period start date" className="flex-1 p-1.5 text-xs bg-violet-950/5 border border-violet-900/15 rounded-lg outline-none" />
                <button disabled={!backfill} onClick={() => { apply(addCycleStart(data, backfill)); setBackfill(""); }} className="px-3 py-1.5 bg-violet-900/10 border border-violet-900/15 text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer">Add earlier period</button>
              </div>
            </div>
          )}

          {/* Privacy controls */}
          <div className={`${card} space-y-3`}>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" checked={data.shareWithCompanion} onChange={(e) => onChange({ ...data, shareWithCompanion: e.target.checked })} className="mt-0.5 accent-rose-500" />
              <span className="text-[11px] leading-relaxed">
                <b className="text-xs">Let my companion know my cycle phase</b>
                <br />
                <span className="text-dark-charcoal/60">So it can be more understanding on harder days. Only the phase name (like "pre-period days") is sent, never your dates or logs.</span>
              </span>
            </label>
            <button
              onClick={() => {
                if (window.confirm("Delete all your period data from this device? This can't be undone.")) onChange({ ...DEFAULT_PERIOD, cycles: [], logs: {} });
              }}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-red-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete all period data
            </button>
          </div>

          <p className="text-[10px] text-dark-charcoal/40 italic leading-relaxed">
            Predictions are estimates to help you plan and look after yourself. They are not medical advice and not a method of birth control. If something feels wrong, please talk to a doctor.
          </p>
        </>
      )}
    </motion.div>
  );
}
