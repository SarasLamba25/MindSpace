import { motion } from "motion/react";
import { Calendar, Heart } from "lucide-react";
import type { MenstrualCycle } from "../types";
import { PERIOD_SYMPTOMS } from "../constants";

interface Props {
  data: MenstrualCycle;
  onChange: (next: MenstrualCycle) => void;
}

export default function PeriodPanel({ data, onChange }: Props) {
  const toggleSymptom = (symptom: string) => {
    const loggedSymptoms = data.loggedSymptoms.includes(symptom)
      ? data.loggedSymptoms.filter((s) => s !== symptom)
      : [...data.loggedSymptoms, symptom];
    onChange({ ...data, loggedSymptoms });
  };

  return (
                    <motion.div
                      key="period-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="p-5 rounded-3xl wellness-glass border-violet-500/15 flex flex-col gap-5"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <Calendar className="w-4 h-4 text-cyan-400" />
                          <h3 className="font-serif text-base font-semibold text-dark-charcoal">Period Cycles & Care Hub</h3>
                        </div>
                        <p className="text-xs text-dark-charcoal/60">
                          A quiet, fully private companion planner supporting girls to track cycles, log bodily symptoms, and view emotional alignment recommendations.
                        </p>
                      </div>

                      {/* Enable toggle block */}
                      <div className="flex items-center justify-between p-3.5 rounded-xl bg-violet-950/30 border border-violet-900/40">
                        <div>
                          <span className="text-xs font-semibold block">Activate Period Care Assistant</span>
                          <span className="text-[10px] text-dark-charcoal/50">Keep cycle trends aligned in notes history</span>
                        </div>
                        <button
                          id="btn-period-active-toggle"
                          onClick={() => {
                            onChange({ ...data, isActive: !data.isActive });
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                            data.isActive
                              ? "bg-red-500 text-warm-bg font-bold shadow-sm"
                              : "bg-violet-900 text-dark-charcoal/80 border border-violet-700/40"
                          }`}
                        >
                          {data.isActive ? "Sensing Active" : "Disabled"}
                        </button>
                      </div>

                      {data.isActive && (
                        <div className="space-y-4 animate-fadeIn">
                          
                          {/* Calendar Last Date Entry */}
                          <div className="p-3 bg-violet-950/20 border border-violet-900/40 rounded-xl space-y-2">
                            <label className="text-[11px] font-mono text-cyan-400 uppercase font-semibold">Start date of last period</label>
                            <input
                              type="date"
                              id="inp-period-last-date"
                              value={data.lastDate}
                              onChange={(e) => {
                                onChange({ ...data, lastDate: e.target.value });
                              }}
                              className="w-full p-2 bg-violet-955 border border-violet-850 text-xs rounded-lg text-dark-charcoal outline-none placeholder:text-dark-charcoal/30 focus:border-cyan-400"
                            />
                          </div>

                          {/* Symptom selection checklist mapping */}
                          <div className="space-y-2">
                            <span className="text-[11px] font-mono text-cyan-400 uppercase font-semibold block">Symptoms logged today</span>
                            <div className="flex flex-wrap gap-2">
                              {PERIOD_SYMPTOMS.map(symptom => {
                                const checked = data.loggedSymptoms.includes(symptom);
                                return (
                                  <button
                                    key={symptom}
                                    id={`symptom-${symptom.toLowerCase().replace(/[^a-z]/g, '')}`}
                                    onClick={() => toggleSymptom(symptom)}
                                    className={`px-2.5 py-1 text-xs rounded-full border transition ${
                                      checked
                                        ? "bg-rose-500/15 border-rose-400 text-rose-200"
                                        : "bg-violet-950/10 border-violet-900/40 text-dark-charcoal/60 hover:border-violet-700"
                                    }`}
                                  >
                                    {symptom}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Compassionate Advice Block */}
                          <div className="p-4 bg-rose-950/20 border border-rose-900/30 rounded-2xl">
                            <div className="flex items-center gap-2 mb-2 text-rose-400">
                              <Heart className="w-4 h-4 fill-rose-400/20" />
                              <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">Compassionate care tips</span>
                            </div>
                            <p className="text-xs text-dark-charcoal/85 leading-relaxed font-sans">
                              {data.loggedSymptoms.length === 0 ? (
                                "Your companion is here. If you are feeling physical discomfort or cramps, log them above to show gentle, tailored relaxation tips."
                              ) : (
                                "Your symptoms are completely valid. Rest your body today and be gentle with yourself. We recommend " +
                                (data.loggedSymptoms.includes("Cramps ⚡") ? "applying local warmth, sipping warm herbal teas, " : "") +
                                (data.loggedSymptoms.includes("Fatigue 🔋") ? "allowing yourself complete guilt-free quiet time to unplug, " : "") +
                                (data.loggedSymptoms.includes("Mood Shifts 🌊") ? "and reminding yourself that physical fatigue always passes with rest. " : "") +
                                "Your MindSpace friend is here ready for a gentle chat."
                              )}
                            </p>
                          </div>
                        </div>
                      )}

                      {!data.isActive && (
                        <div className="p-6 rounded-2xl bg-violet-955/10 border border-violet-900/20 text-center text-xs text-dark-charcoal/45 italic leading-relaxed">
                          The period tracker is completely private and saved on your device, giving you a secure, compassionate space to log cycles. Toggle activation above to begin.
                        </div>
                      )}

                    </motion.div>
  );
}
