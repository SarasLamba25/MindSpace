import { Message } from "../types";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { 
  Heart, 
  Sparkles, 
  Activity, 
  Brain, 
  Lightbulb, 
  AlertTriangle, 
  Compass, 
  Smile, 
  PartyPopper,
  Compass as GuideIcon
} from "lucide-react";

interface EmotionalInsightsDashboardProps {
  messages: Message[];
}

export default function EmotionalInsightsDashboard({ messages }: EmotionalInsightsDashboardProps) {
  // Extract analyzed responses
  const analyzedTimeline = messages
    .filter((msg) => msg.role === "model" && msg.analysis)
    .map((msg, index) => {
      const a = msg.analysis!;
      return {
        step: `Refl ${index + 1}`,
        distress: a.distress,
        openness: a.openness,
        happiness: a.happinessPoints || 50,
        theme: a.theme,
        tone: a.tone,
        insight: a.insight,
        motivation: a.motivation || "You are doing wonderful, take things one step at a time.",
        cognitive: a.cognitivePattern || "Grounded Reflection",
        time: new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    });

  const current = analyzedTimeline[analyzedTimeline.length - 1];

  // Cognitive Pattern compiler across this session
  const cognitiveCount: Record<string, number> = {};
  analyzedTimeline.forEach((item) => {
    if (item.cognitive) {
      cognitiveCount[item.cognitive] = (cognitiveCount[item.cognitive] || 0) + 1;
    }
  });

  const cognitiveLabels: Record<string, { title: string; hint: string }> = {
    Catastrophizing: {
      title: "Catastrophizing",
      hint: "We can occasionally spin a small thread of worry into a worst-case scenario. Gently step back; let facts organize and soothe your immediate fears.",
    },
    Overthinking: {
      title: "Overthinking",
      hint: "Cyclic analysis can keep thoughts stuck in an infinite loop. Give the analytical gears a rest and shift your focus to the physical touch of your breathing.",
    },
    "Mind-Reading": {
      title: "Mind-Reading",
      hint: "Assuming we know what others are thinking can amplify anxiety. Release those imagined assumptions and focus on your own centering truth.",
    },
    "Self-Blame": {
      title: "Self-Blame",
      hint: "Taking the heavy weights of difficult situations entirely on your shoulders can hurt. Try offering yourself the same grace you would offer a dear friend.",
    },
    "Grounded Reflection": {
      title: "Grounded Reflection",
      hint: "Seeing complex boundaries clearly, separating worries from direct facts. A healthy foundation for steady problem-solving.",
    },
    "Self-Compassion": {
      title: "Self-Compassion",
      hint: "Treating your own feelings with deep empathy, active kindness, and gentle care. A beautiful and healthy practice of self-love.",
    }
  };

  const getToneBadgeColor = (tone: string) => {
    switch (tone?.toLowerCase()) {
      case "anxious":
        return "bg-amber-950/40 text-amber-300 border border-amber-800/40";
      case "sad":
        return "bg-blue-950/40 text-blue-300 border border-blue-900/40";
      case "angry":
        return "bg-red-950/40 text-red-300 border border-red-900/40";
      case "hopeful":
        return "bg-emerald-950/40 text-emerald-300 border border-emerald-800/40";
      case "calm":
        return "bg-cyan-950/40 text-cyan-300 border border-cyan-800/40";
      default:
        return "bg-violet-950/40 text-violet-300 border border-violet-800/40";
    }
  };

  return (
    <div className="flex flex-col gap-6">

      {/* Happiness Meter + Companion Motivation Board */}
      <div className="p-6 rounded-3xl wellness-glass border-violet-500/15 relative overflow-hidden flex flex-col md:flex-row gap-6">
        {/* Glow backdrop */}
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-honey-gold/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col items-center justify-center text-center md:border-r border-violet-900/10 md:pr-8 min-w-[170px]">
          <span className="text-xs font-mono text-sage-green font-semibold tracking-widest uppercase mb-1">
            Well-being Balance
          </span>
          <h4 className="font-serif text-sm font-medium text-dark-charcoal mb-4">Happiness Score</h4>

          {/* Dial simulation */}
          <div className="relative w-28 h-28 flex items-center justify-center">
            {/* Steady border ring */}
            <div className="absolute inset-0 rounded-full border border-violet-900/10" />
            <div className="text-center">
              <span className="text-3xl font-mono font-bold text-sage-green">
                {current ? current.happiness : 50}
              </span>
              <span className="text-xs text-dark-charcoal/70 block font-mono">pts</span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-1.5 text-xs text-dark-charcoal/80">
            <Smile className="w-4 h-4 text-sage-green" />
            <span>
              {current ? (
                current.happiness > 70 ? "High peace & joy" : 
                current.happiness > 40 ? "Steady balance" : 
                "Needs caring space"
              ) : "Awaiting first response"}
            </span>
          </div>
        </div>

        {/* Motivational counselor whisper card */}
        <div id="motivation-board" className="flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2 text-sage-green">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-mono tracking-wider font-semibold uppercase">Daily Encouragement</span>
            </div>
            <p className="font-serif text-dark-charcoal text-base leading-relaxed italic md:text-lg">
              "{current ? current.motivation : INITIAL_GUIDE_WHISPER}"
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-violet-950/10 flex flex-wrap items-center gap-3 text-xs text-dark-charcoal/60">
            <span>Detected Focus:</span>
            <span className="px-2.5 py-1 rounded-full bg-violet-900/10 border border-violet-850/15 text-sage-green font-mono capitalize">
              {current?.theme || "General Insight"}
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[11px] uppercase font-bold tracking-wider ${getToneBadgeColor(current?.tone || "calm")}`}>
              {current?.tone || "Peaceful"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Temporal Graph & Mental Cartography split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Chart zone */}
        <div className="lg:col-span-8 rounded-3xl wellness-glass p-6 border-violet-500/15 flex flex-col justify-between">
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-1 text-sage-green">
              <Activity className="w-4 h-4" />
              <h3 className="font-serif text-base font-medium text-dark-charcoal">Inner Landscape Timeline</h3>
            </div>
            <p className="text-xs text-dark-charcoal/60">Tracking your emotional distress level relative to your openness and reflection over time</p>
          </div>

          <div className="h-64 w-full">
            {analyzedTimeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analyzedTimeline}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorDistress" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#AF4F31" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#AF4F31" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorOpenness" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3DD1D8" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#3DD1D8" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(136, 62, 195, 0.05)" />
                  <XAxis dataKey="step" stroke="#1E1B18" fontSize={11} tickLine={false} />
                  <YAxis stroke="#1E1B18" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "#FFFFFF", 
                      border: "1px solid rgba(30, 27, 24, 0.07)", 
                      borderRadius: "16px",
                      fontSize: "12px",
                      color: "#1E1B18"
                    }} 
                  />
                  <Area type="monotone" dataKey="distress" name="Distress Level" stroke="#AF4F31" fillOpacity={1} fill="url(#colorDistress)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="openness" name="Openness Level" stroke="#3DD1D8" fillOpacity={1} fill="url(#colorOpenness)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center border border-dashed border-violet-900/10 rounded-2xl bg-warm-bg/50 p-6 text-center">
                <Compass className="w-8 h-8 text-neutral-400 mb-2 animate-pulse" />
                <span className="text-sm font-medium text-dark-charcoal">No session data logged yet</span>
                <p className="text-xs text-dark-charcoal/50 mt-1 max-w-xs">Share some of your feelings with the companion, and your emotional wellness chart will build dynamically here.</p>
              </div>
            )}
          </div>
        </div>

        {/* Cognitive Landscape Tracker (How they think) */}
        <div className="lg:col-span-4 rounded-3xl wellness-glass p-5 border-violet-500/15 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3 text-sage-green">
              <Brain className="w-4 h-4 text-sage-green" />
              <h4 className="font-serif text-base font-semibold text-dark-charcoal">Thinking Habits</h4>
            </div>
            
            <p className="text-xs text-dark-charcoal/60 mb-4">
              Your supportive companion gently notes constructive or cyclic thinking habits during your sessions to build healthy self-awareness:
            </p>

            <div className="space-y-4">
              {Object.keys(cognitiveCount).length > 0 ? (
                Object.entries(cognitiveCount).map(([pattern, count]) => {
                  const meta = cognitiveLabels[pattern] || { title: pattern, hint: "A thinking pattern noted in your logs." };
                  return (
                    <div key={pattern} className="p-3 rounded-xl bg-violet-95/10 border border-violet-900/10">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-semibold text-sage-green font-serif">{meta.title}</span>
                        <span className="text-[10px] font-mono text-sage-green bg-violet-100 border border-violet-900/10 px-2 py-0.5 rounded-full font-bold">
                          Noted {count}x
                        </span>
                      </div>
                      <p className="text-[11px] text-dark-charcoal/70 leading-relaxed font-sans">{meta.hint}</p>
                    </div>
                  );
                })
              ) : (
                <div className="p-4 rounded-2xl bg-violet-90/10 border border-violet-900/10 text-center text-xs text-dark-charcoal/45 italic leading-relaxed">
                  Habits and mindful recommendations will appear here as you chat.
                </div>
              )}

              {/* Display latest clinical insight */}
              {current?.insight && (
                <div className="p-3 rounded-xl bg-emerald-100/40 border border-emerald-900/10 flex gap-2.5 items-start mt-4">
                  <Lightbulb className="w-4 h-4 text-emerald-850 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-mono text-emerald-850 font-bold block uppercase">Counselor Insight</span>
                    <p className="text-xs text-dark-charcoal/85 mt-0.5 font-sans leading-relaxed">{current.insight}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-violet-900/10 text-[9px] text-dark-charcoal/40 leading-tight">
            These noted patterns are compiled strictly to help guide regular reflection and mindfulness training, never for formal medical diagnosis.
          </div>
        </div>

      </div>

    </div>
  );
}

const INITIAL_GUIDE_WHISPER = "Let's take a deep breath. Start sharing your day with me, and we'll walk through any challenges together in complete comfort.";
