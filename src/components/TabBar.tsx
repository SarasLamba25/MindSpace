import { Activity, Brain, Calendar, Feather, FileSpreadsheet, ShieldAlert } from "lucide-react";
import type { TabId } from "../constants";

const TABS: { id: TabId; label: string; Icon: typeof Activity }[] = [
  { id: "insights", label: "Landscape", Icon: Activity },
  { id: "period", label: "Period Care", Icon: Calendar },
  { id: "relief", label: "Relief Rituals", Icon: Brain },
  { id: "breathing", label: "Anchor", Icon: Feather },
  { id: "safety", label: "Circle", Icon: ShieldAlert },
  { id: "sheets", label: "Google Sheets Sync", Icon: FileSpreadsheet },
];

interface Props {
  active: TabId;
  onChange: (id: TabId) => void;
  periodCareOn: boolean;
  onAddPeriodCare: () => void;
}

export default function TabBar({ active, onChange, periodCareOn, onAddPeriodCare }: Props) {
  const tabs = TABS.filter((t) => t.id !== "period" || periodCareOn);
  return (
    <div role="tablist" className="flex overflow-x-auto bg-violet-950/50 border border-violet-900/40 p-1 rounded-2xl gap-1 shrink-0 scrollbar-none">
      {tabs.map(({ id, label, Icon }) => (
        <button
          key={id}
          id={`tab-${id}`}
          role="tab"
          aria-selected={active === id}
          onClick={() => onChange(id)}
          className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
            active === id ? "bg-cyan-500 text-warm-bg shadow-sm font-bold" : "text-dark-charcoal/70 hover:bg-violet-900/30 hover:text-dark-charcoal"
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
          <span>{label}</span>
        </button>
      ))}
      {!periodCareOn && (
        <button
          id="btn-add-period-care"
          onClick={onAddPeriodCare}
          className="px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-dashed border-rose-400/60 text-rose-700 hover:bg-rose-500/10 cursor-pointer"
        >
          + Period Care
        </button>
      )}
    </div>
  );
}
