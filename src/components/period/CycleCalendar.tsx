import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MenstrualCycle } from "../../types";
import { addDays, parseISO, toISO, type CycleStats, type Prediction } from "../../lib/cycle";

interface Props {
  data: MenstrualCycle;
  stats: CycleStats;
  prediction: Prediction | null;
  today: string;
  selected: string;
  onSelect: (date: string) => void;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export default function CycleCalendar({ data, stats, prediction, today, selected, onSelect }: Props) {
  const [view, setView] = useState(() => selected.slice(0, 7)); // YYYY-MM

  const { logged, expected, predicted } = useMemo(() => {
    const logged = new Set<string>();
    const expected = new Set<string>();
    const predicted = new Set<string>();
    for (const c of data.cycles) {
      const len = c.end ? Math.min(10, Math.round((parseISO(c.end) - parseISO(c.start)) / 86_400_000) + 1) : stats.periodLength;
      for (let i = 0; i < len; i++) {
        const d = addDays(c.start, i);
        (d <= today ? logged : expected).add(d);
      }
    }
    if (prediction) for (let i = 0; i < stats.periodLength; i++) predicted.add(addDays(prediction.nextStart, i));
    return { logged, expected, predicted };
  }, [data.cycles, stats.periodLength, prediction, today]);

  const [year, month] = view.split("-").map(Number);
  const firstOfMonth = `${view}-01`;
  const leading = new Date(parseISO(firstOfMonth)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array(leading).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toISO(Date.UTC(year, month - 1, i + 1))),
  ];

  const shift = (delta: number) => setView(toISO(Date.UTC(year, month - 1 + delta, 1)).slice(0, 7));
  const title = new Date(parseISO(firstOfMonth)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="p-3 rounded-2xl bg-violet-950/5 border border-violet-900/10">
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => shift(-1)} aria-label="Previous month" className="p-1.5 rounded-lg hover:bg-violet-900/10 cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-serif font-semibold">{title}</span>
        <button onClick={() => shift(1)} aria-label="Next month" className="p-1.5 rounded-lg hover:bg-violet-900/10 cursor-pointer">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="text-[10px] font-mono text-dark-charcoal/40">
            {w}
          </span>
        ))}
        {cells.map((date, i) => {
          if (!date) return <span key={`b${i}`} />;
          const future = date > today;
          const cls = [
            "relative h-8 rounded-lg text-[11px] flex items-center justify-center transition",
            logged.has(date) ? "bg-rose-500 text-white font-semibold" : expected.has(date) ? "bg-rose-200 text-rose-800" : predicted.has(date) ? "border border-dashed border-rose-400 text-rose-700" : "text-dark-charcoal/80",
            date === today ? "ring-2 ring-cyan-500" : "",
            date === selected ? "outline outline-2 outline-sage-green" : "",
            future ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-violet-900/10",
          ].join(" ");
          return (
            <button key={date} disabled={future} onClick={() => onSelect(date)} className={cls} aria-label={date} aria-pressed={date === selected}>
              {Number(date.slice(8))}
              {data.logs[date] && <span className={`absolute bottom-0.5 w-1 h-1 rounded-full ${logged.has(date) ? "bg-white" : "bg-sage-green"}`} />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[10px] text-dark-charcoal/50">
        <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-rose-500 inline-block" /> Period</span>
        <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded border border-dashed border-rose-400 inline-block" /> Expected</span>
        <span className="flex items-center gap-1"><i className="w-1.5 h-1.5 rounded-full bg-sage-green inline-block" /> Logged</span>
      </div>
    </div>
  );
}
