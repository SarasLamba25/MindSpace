import type { DayLog, Flow } from "../../types";
import { PERIOD_SYMPTOMS } from "../../constants";

interface Props {
  date: string;
  label: string;
  log: DayLog;
  canMarkStart: boolean;
  onChange: (patch: Partial<DayLog>) => void;
  onMarkStart: () => void;
}

const FLOWS: { id: Flow; label: string }[] = [
  { id: "none", label: "None" },
  { id: "spotting", label: "Spotting" },
  { id: "light", label: "Light" },
  { id: "medium", label: "Medium" },
  { id: "heavy", label: "Heavy" },
];
const MOODS = ["😞", "😕", "😐", "🙂", "😊"];
const ENERGY = ["Very low", "Low", "Okay", "Good", "High"];

const chip = (on: boolean) =>
  `px-2.5 py-1 text-xs rounded-full border transition cursor-pointer ${on ? "bg-rose-500/15 border-rose-400 text-rose-700 font-semibold" : "bg-violet-950/5 border-violet-900/15 text-dark-charcoal/70 hover:border-violet-700"}`;

export default function DayLogForm({ date, label, log, canMarkStart, onChange, onMarkStart }: Props) {
  const toggleSymptom = (s: string) => onChange({ symptoms: log.symptoms.includes(s) ? log.symptoms.filter((x) => x !== s) : [...log.symptoms, s] });
  const toggle = <T,>(current: T | undefined, value: T): T | undefined => (current === value ? undefined : value);

  return (
    <div className="space-y-4 p-4 rounded-2xl bg-violet-950/5 border border-violet-900/10" data-date={date}>
      <div className="text-xs font-serif font-semibold">How are you on {label}?</div>

      <div className="space-y-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-sage-green font-bold">Flow</span>
        <div className="flex flex-wrap gap-1.5">
          {FLOWS.map((f) => (
            <button key={f.id} onClick={() => onChange({ flow: toggle(log.flow, f.id) })} className={chip(log.flow === f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        {canMarkStart && log.flow && log.flow !== "none" && log.flow !== "spotting" && (
          <button onClick={onMarkStart} className="mt-1 text-[11px] font-semibold text-rose-700 underline cursor-pointer">
            Mark this as the first day of my period
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-mono uppercase tracking-wider text-sage-green font-bold">Pain</span>
          <span className="text-[11px] text-dark-charcoal/60">{log.pain === undefined ? "not logged" : `${log.pain} / 10`}</span>
        </div>
        <input
          type="range"
          min={0}
          max={10}
          value={log.pain ?? 0}
          onChange={(e) => onChange({ pain: Number(e.target.value) })}
          aria-label="Pain level"
          className="w-full accent-rose-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-sage-green font-bold">Mood</span>
          <div className="flex gap-1">
            {MOODS.map((m, i) => (
              <button key={m} aria-label={`Mood ${i + 1} of 5`} onClick={() => onChange({ mood: toggle(log.mood, i + 1) })} className={`text-lg px-1.5 py-0.5 rounded-lg cursor-pointer ${log.mood === i + 1 ? "bg-rose-500/15 ring-1 ring-rose-400" : "hover:bg-violet-900/10"}`}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-sage-green font-bold">Energy</span>
          <select
            value={log.energy ?? ""}
            onChange={(e) => onChange({ energy: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full p-1.5 text-xs bg-violet-950/5 border border-violet-900/15 rounded-lg outline-none"
            aria-label="Energy level"
          >
            <option value="">Not logged</option>
            {ENERGY.map((e, i) => (
              <option key={e} value={i + 1}>{e}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-sage-green font-bold">Symptoms</span>
        <div className="flex flex-wrap gap-1.5">
          {PERIOD_SYMPTOMS.map((s) => (
            <button key={s} id={`symptom-${s.toLowerCase().replace(/[^a-z]/g, "")}`} onClick={() => toggleSymptom(s)} className={chip(log.symptoms.includes(s))}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <input
        type="text"
        maxLength={200}
        value={log.note ?? ""}
        onChange={(e) => onChange({ note: e.target.value })}
        placeholder="A private note (optional)"
        className="w-full p-2 text-xs bg-violet-950/5 border border-violet-900/15 rounded-lg outline-none focus:border-sage-green/50 placeholder:text-dark-charcoal/30"
      />
    </div>
  );
}
