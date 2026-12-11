import { useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
import { TrendingUp } from "lucide-react";
import type { Message } from "../types";
import { forecastDistress, type RiskLevel } from "../lib/prediction";

const RISK_STYLE: Record<RiskLevel, { label: string; cls: string }> = {
  low: { label: "Low", cls: "bg-emerald-500/15 text-emerald-700 border-emerald-700/20" },
  watch: { label: "Keep an eye", cls: "bg-amber-500/15 text-amber-700 border-amber-700/20" },
  elevated: { label: "Elevated", cls: "bg-orange-500/15 text-orange-700 border-orange-700/20" },
  high: { label: "High", cls: "bg-red-500/15 text-red-700 border-red-700/20" },
};

const ADVICE: Record<RiskLevel, string> = {
  low: "Things look steady. Keep doing what helps you.",
  watch: "A little tension is building. A breathing exercise or a short walk could help.",
  elevated: "Your stress has been climbing. Consider the Anchor tab and talking to someone you trust.",
  high: "Your distress is high or climbing. Please reach out to someone you trust, or see the helplines in the Circle tab.",
};

export default function DistressForecastCard({ messages }: { messages: Message[] }) {
  const forecast = useMemo(
    () => forecastDistress(messages.filter((m) => m.role === "model" && m.analysis).map((m) => m.analysis!.distress)),
    [messages]
  );

  if (!forecast) {
    return (
      <div className="p-4 rounded-3xl wellness-glass border-violet-500/15 text-xs text-dark-charcoal/60">
        <div className="flex items-center gap-2 mb-1 font-serif font-semibold text-dark-charcoal text-sm">
          <TrendingUp className="w-4 h-4 text-cyan-500" /> Distress outlook
        </div>
        Share a few more check-ins and MindSpace will show how your stress is trending.
      </div>
    );
  }

  const recent = messages.filter((m) => m.role === "model" && m.analysis).map((m) => m.analysis!.distress).slice(-8);
  const data = [
    ...recent.map((v, i) => ({ label: `#${i + 1}`, actual: v, projected: i === recent.length - 1 ? v : undefined as number | undefined })),
    ...forecast.projected.map((v, i) => ({ label: `+${i + 1}`, actual: undefined as number | undefined, projected: v })),
  ];
  const risk = RISK_STYLE[forecast.risk];

  return (
    <div className="p-4 rounded-3xl wellness-glass border-violet-500/15 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-serif font-semibold text-dark-charcoal text-sm">
          <TrendingUp className="w-4 h-4 text-cyan-500" /> Distress outlook
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${risk.cls}`}>{risk.label}</span>
      </div>

      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,27,24,0.08)" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
            <Tooltip />
            <ReferenceLine y={70} stroke="rgba(185,28,28,0.35)" strokeDasharray="4 4" />
            <Line type="monotone" dataKey="actual" name="Distress" stroke="#566E58" strokeWidth={2} dot={{ r: 2 }} connectNulls isAnimationActive={false} />
            <Line type="monotone" dataKey="projected" name="Projected" stroke="#C06C54" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 2 }} connectNulls isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="text-xs text-dark-charcoal/80 leading-relaxed">{ADVICE[forecast.risk]}</p>
      <ul className="text-[11px] text-dark-charcoal/60 list-disc pl-4 space-y-0.5">
        {forecast.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="text-[10px] text-dark-charcoal/40 italic leading-snug">
        Based on {forecast.count} check-ins ({forecast.confidence} confidence). This is a simple trend estimate to help you reflect, not a medical assessment.
      </p>
    </div>
  );
}
