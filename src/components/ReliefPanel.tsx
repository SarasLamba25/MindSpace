import { motion } from "motion/react";
import { Brain } from "lucide-react";
import type { Suggestion } from "../lib/relief";

export default function ReliefPanel({ suggestions }: { suggestions: Suggestion[] }) {
  return (
                    <motion.div
                      key="relief-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="p-5 rounded-3xl wellness-glass border-violet-500/15 flex flex-col gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <Brain className="w-4 h-4 text-cyan-400" />
                          <h3 className="font-serif text-base font-semibold text-dark-charcoal">Tailored Relief Suggestions</h3>
                        </div>
                        <p className="text-xs text-dark-charcoal/60">
                          These concrete relief recommendations compile dynamically by matching your personal interest choices with your current emotional tone.
                        </p>
                      </div>

                      {/* Align display listing cards */}
                      <div className="space-y-3.5">
                        {suggestions.map((rec, idx) => (
                          <div key={idx} className="p-3.5 rounded-2xl bg-violet-950/20 border border-violet-950/80 hover:border-cyan-500/20 transition duration-300">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[10px] font-mono tracking-widest uppercase text-cyan-400 font-bold">{rec.type}</span>
                            </div>
                            <h4 className="text-xs font-serif font-bold text-dark-charcoal">{rec.title}</h4>
                            <p className="text-[11px] text-dark-charcoal/75 leading-relaxed mt-1 font-sans">{rec.desc}</p>
                          </div>
                        ))}
                      </div>

                      <div className="p-3 rounded-lg bg-violet-950/10 border border-violet-900/40 text-[9px] text-dark-charcoal/40 font-mono text-center">
                        Toggle different interest anchors in Profile settings or landing cards to compile customized rituals.
                      </div>
                    </motion.div>
  );
}
