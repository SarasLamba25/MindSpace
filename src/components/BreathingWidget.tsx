import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Play, 
  Pause, 
  RefreshCw, 
  Feather, 
  Sparkles, 
  Eye, 
  Ear, 
  Heart, 
  Smile, 
  Check, 
  ChevronRight,
  AlertCircle
} from "lucide-react";

type CalmingActivity = "box" | "relax" | "grounding";

export default function CalmingWidget() {
  const [activeActivity, setActiveActivity] = useState<CalmingActivity>("box");
  
  // --- Breathing State Variables ---
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [breathStep, setBreathStep] = useState<"Inhale" | "Hold" | "Exhale" | "Rest">("Inhale");
  const [breathTimeLeft, setBreathTimeLeft] = useState(4);
  const [breathCount, setBreathCount] = useState(0);

  // --- 5-4-3-2-1 Grounding State Variables ---
  const [groundingStep, setGroundingStep] = useState<number>(0); // 0 = See, 1 = Touch, 2 = Hear, 3 = Smell, 4 = Taste, 5 = Complete
  const [groundingInputs, setGroundingInputs] = useState({
    see: ["", "", "", "", ""],
    touch: ["", "", "", ""],
    hear: ["", "", ""],
    smell: ["", ""],
    taste: [""]
  });
  // Checklist-based tracking so users can just tick off things if they prefer not to type
  const [groundingTicks, setGroundingTicks] = useState({
    see: [false, false, false, false, false],
    touch: [false, false, false, false],
    hear: [false, false, false],
    smell: [false, false],
    taste: [false]
  });

  // Dual Breathing Configurations
  const DURATIONS = {
    box: { Inhale: 4, Hold: 4, Exhale: 4, Rest: 4 },
    relax: { Inhale: 4, Hold: 7, Exhale: 8, Rest: 0 }, // 4-7-8 does not use a rest pause, starts inhale immediately
  };

  // Switch between activities smoothly
  const handleActivityChange = (activity: CalmingActivity) => {
    setActiveActivity(activity);
    
    // Reset breathing states
    setIsBreathingActive(false);
    setBreathStep("Inhale");
    setBreathCount(0);
    setBreathTimeLeft(activity === "relax" ? DURATIONS.relax.Inhale : DURATIONS.box.Inhale);

    // Reset grounding states
    setGroundingStep(0);
    setGroundingInputs({
      see: ["", "", "", "", ""],
      touch: ["", "", "", ""],
      hear: ["", "", ""],
      smell: ["", ""],
      taste: [""]
    });
    setGroundingTicks({
      see: [false, false, false, false, false],
      touch: [false, false, false, false],
      hear: [false, false, false],
      smell: [false, false],
      taste: [false]
    });
  };

  // Dual breathing timer hook
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isBreathingActive && activeActivity !== "grounding") {
      const mode = activeActivity as "box" | "relax";
      interval = setInterval(() => {
        setBreathTimeLeft((prev) => {
          if (prev <= 1) {
            // Determine next step
            let next: "Inhale" | "Hold" | "Exhale" | "Rest" = "Inhale";
            
            if (mode === "box") {
              if (breathStep === "Inhale") next = "Hold";
              else if (breathStep === "Hold") next = "Exhale";
              else if (breathStep === "Exhale") next = "Rest";
              else {
                setBreathCount((c) => c + 1);
                next = "Inhale";
              }
            } else if (mode === "relax") {
              // 4-7-8: Inhale -> Hold -> Exhale -> Inhale (no rest)
              if (breathStep === "Inhale") next = "Hold";
              else if (breathStep === "Hold") next = "Exhale";
              else {
                setBreathCount((c) => c + 1);
                next = "Inhale";
              }
            }

            setBreathStep(next);
            return DURATIONS[mode][next];
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isBreathingActive, breathStep, activeActivity]);

  const handleBreathingToggle = () => {
    setIsBreathingActive(!isBreathingActive);
    if (!isBreathingActive) {
      setBreathStep("Inhale");
      setBreathTimeLeft(activeActivity === "relax" ? DURATIONS.relax.Inhale : DURATIONS.box.Inhale);
    }
  };

  const handleBreathingReset = () => {
    setIsBreathingActive(false);
    setBreathStep("Inhale");
    setBreathTimeLeft(activeActivity === "relax" ? DURATIONS.relax.Inhale : DURATIONS.box.Inhale);
    setBreathCount(0);
  };

  // Breathing graphics options
  const getCircleMotion = () => {
    if (!isBreathingActive) return { scale: 1.0, backgroundColor: "rgba(136, 62, 195, 0.2)" };
    
    switch (breathStep) {
      case "Inhale":
        return { scale: 1.5, backgroundColor: "rgba(61, 209, 216, 0.65)" }; // Expanding cyan
      case "Hold":
        return { scale: 1.5, backgroundColor: "rgba(136, 62, 195, 0.75)" }; // Large full violet
      case "Exhale":
        return { scale: 1.0, backgroundColor: "rgba(61, 209, 216, 0.4)" }; // Returning small cyan
      case "Rest":
        return { scale: 1.0, backgroundColor: "rgba(243, 188, 94, 0.25)" }; // Amber resting pause
      default:
        return { scale: 1.0, backgroundColor: "rgba(136, 62, 195, 0.2)" };
    }
  };

  const getStepInstruction = () => {
    if (!isBreathingActive) {
      return activeActivity === "relax" 
        ? "Tap Play to begin 4-7-8 relaxing breath guidance"
        : "Tap Play to begin 4-4-4-4 box breathing guidance";
    }

    switch (breathStep) {
      case "Inhale":
        return "Breathe in through your nose gently, feeling clean energy fill your chest...";
      case "Hold":
        return "Hold your breath, letting extreme stillness and quiet wash over you...";
      case "Exhale":
        return "Exhale fully and slowly through your mouth, letting all your worries dissolve...";
      case "Rest":
        return "Simply rest and wait. Your body is matching peace and balance...";
      default:
        return "";
    }
  };

  // Grounding helper step structures
  const GROUNDING_STEPS = [
    {
      title: "5 Things You Can See",
      instruction: "Look around you carefully. Identify 5 objects in your immediate room or space.",
      key: "see",
      placeholder: "e.g., A green plant on the desk, sunlight path, wooden floor pattern...",
      count: 5,
      icon: <Eye className="w-6 h-6 text-cyan-400" />
    },
    {
      title: "4 Things You Can Touch",
      instruction: "Pay attention to your body. Identify 4 physical textures or feelings.",
      key: "touch",
      placeholder: "e.g., Soft linen of my pants, cool keyboard metal, sturdy chair back...",
      count: 4,
      icon: <Check className="w-6 h-6 text-violet-400 animate-pulse" />
    },
    {
      title: "3 Things You Can Hear",
      instruction: "Tune your ears out of your thoughts. Identify 3 distinct background sounds.",
      key: "hear",
      placeholder: "e.g., Whir of the computer fan, distant passing cars, a bird outside...",
      count: 3,
      icon: <Ear className="w-6 h-6 text-amber-300" />
    },
    {
      title: "2 Things You Can Smell",
      instruction: "Direct your smell senses. Identify 2 aromas or subtle scents close to you.",
      key: "smell",
      placeholder: "e.g., Fresh coffee grounds, lavender soap, rain-infused breeze...",
      count: 2,
      icon: <Feather className="w-6 h-6 text-teal-400" />
    },
    {
      title: "1 Thing You Can Taste",
      instruction: "Acknowledge 1 flavor or physical taste in your mouth, or note the feeling of clean air.",
      key: "taste",
      placeholder: "e.g., Subtle mint toothpaste, morning water, or simply slow breath taste...",
      count: 1,
      icon: <Smile className="w-6 h-6 text-emerald-400" />
    }
  ];

  const handleInputText = (key: string, idx: number, val: string) => {
    setGroundingInputs(prev => {
      const copy = { ...prev };
      const arr = [...(copy[key as keyof typeof copy] as string[])];
      arr[idx] = val;
      return { ...copy, [key]: arr };
    });

    if (val.trim() !== "") {
      handleToggleTick(key, idx, true);
    }
  };

  const handleToggleTick = (key: string, idx: number, forceState?: boolean) => {
    setGroundingTicks(prev => {
      const copy = { ...prev };
      const arr = [...(copy[key as keyof typeof copy] as boolean[])];
      arr[idx] = forceState !== undefined ? forceState : !arr[idx];
      return { ...copy, [key]: arr };
    });
  };

  const isCurrentGroundingStepFinished = () => {
    if (groundingStep >= GROUNDING_STEPS.length) return true;
    const current = GROUNDING_STEPS[groundingStep];
    const key = current.key as keyof typeof groundingTicks;
    const ticks = groundingTicks[key];
    const inputs = groundingInputs[key];
    
    // Completed if either the ticks array is all true OR inputs are populated
    return ticks.every((t, i) => t || inputs[i].trim().length > 0);
  };

  const forceCompleteStep = () => {
    const current = GROUNDING_STEPS[groundingStep];
    const key = current.key as keyof typeof groundingTicks;
    
    setGroundingTicks(prev => {
      const copy = { ...prev };
      const arr = [...(copy[key] as boolean[])].map(() => true);
      return { ...copy, [key]: arr };
    });

    setGroundingStep(prev => prev + 1);
  };

  const restartGrounding = () => {
    setGroundingStep(0);
    setGroundingInputs({
      see: ["", "", "", "", ""],
      touch: ["", "", "", ""],
      hear: ["", "", ""],
      smell: ["", ""],
      taste: [""]
    });
    setGroundingTicks({
      see: [false, false, false, false, false],
      touch: [false, false, false, false],
      hear: [false, false, false],
      smell: [false, false],
      taste: [false]
    });
  };

  return (
    <div id="mindspace-calming-hub" className="flex flex-col gap-5">
      
      {/* Activity selector tabs */}
      <div className="flex bg-violet-950/45 border border-violet-900/25 p-1 rounded-2xl gap-1 shrink-0">
        <button
          id="btn-switch-box"
          onClick={() => handleActivityChange("box")}
          className={`flex-1 py-2 text-center rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
            activeActivity === "box"
              ? "bg-cyan-500 text-warm-bg shadow-sm font-bold scale-[1.01]"
              : "text-dark-charcoal/75 hover:bg-violet-900/20 hover:text-dark-charcoal"
          }`}
        >
          Box Breathing (4-4-4-4)
        </button>

        <button
          id="btn-switch-relax"
          onClick={() => handleActivityChange("relax")}
          className={`flex-1 py-2 text-center rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
            activeActivity === "relax"
              ? "bg-cyan-500 text-warm-bg shadow-sm font-bold scale-[1.01]"
              : "text-dark-charcoal/75 hover:bg-violet-900/20 hover:text-dark-charcoal"
          }`}
        >
          Relaxing (4-7-8)
        </button>

        <button
          id="btn-switch-grounding"
          onClick={() => handleActivityChange("grounding")}
          className={`flex-1 py-2 text-center rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
            activeActivity === "grounding"
              ? "bg-cyan-500 text-warm-bg shadow-sm font-bold scale-[1.01]"
              : "text-dark-charcoal/75 hover:bg-violet-900/20 hover:text-dark-charcoal"
          }`}
        >
          5-4-3-2-1 Ground
        </button>
      </div>

      {/* Primary Area Render */}
      <AnimatePresence mode="wait">
        
        {/* --- BREATHING EXERCISES CONTENT DISPLAY --- */}
        {activeActivity !== "grounding" && (
          <motion.div
            key="breathing-modes"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="p-8 rounded-3xl wellness-glass border-violet-500/15 flex flex-col items-center justify-between relative overflow-hidden"
          >
            {/* Ambient background accent flare */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center gap-2 mb-6">
              <Feather className="w-5 h-5 text-cyan-400 animate-pulse" />
              <h3 className="font-serif text-lg font-medium text-dark-charcoal">
                {activeActivity === "box" ? "Breathing Anchor (4-4-4-4)" : "Nervous System Reset (4-7-8)"}
              </h3>
            </div>

            <div className="relative w-64 h-64 flex items-center justify-center mb-8">
              {/* Outer pulsing rings */}
              <AnimatePresence>
                {isBreathingActive && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0.15 }}
                    animate={{
                      scale: breathStep === "Inhale" || breathStep === "Hold" ? 1.7 : 1.1,
                      opacity: [0.1, 0.25, 0.1],
                    }}
                    transition={{
                      duration: activeActivity === "relax" && breathStep === "Hold" ? 7 : 4,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="absolute inset-0 rounded-full bg-violet-900/10 border border-violet-500/20 pointer-events-none"
                  />
                )}
              </AnimatePresence>

              {/* Core Breathing Circle Button */}
              <motion.div
                animate={getCircleMotion()}
                transition={{ 
                  duration: !isBreathingActive ? 0.4 : (breathStep === "Inhale" ? 4 : (breathStep === "Exhale" ? (activeActivity === "relax" ? 8 : 4) : 0.6)), 
                  ease: "easeInOut" 
                }}
                className="w-36 h-36 rounded-full flex flex-col items-center justify-center text-center shadow-[0_0_35px_rgba(136,62,195,0.25)] border border-dark-charcoal/15 cursor-pointer transform relative z-10 select-none"
                onClick={handleBreathingToggle}
              >
                <span className="text-dark-charcoal font-serif text-base font-semibold tracking-wide">
                  {isBreathingActive ? breathStep : "Begin"}
                </span>
                {isBreathingActive && (
                  <span className="text-cyan-250 text-sm mt-1.5 font-mono font-bold">
                    {breathTimeLeft}s
                  </span>
                )}
              </motion.div>
            </div>

            <p className="text-xs text-dark-charcoal/80 text-center min-h-[44px] max-w-xs mb-6 px-4 font-sans leading-relaxed">
              {getStepInstruction()}
            </p>

            {/* Quick specifications helper tag */}
            <div className="mb-6 px-3 py-1 bg-violet-950/10 border border-violet-900/10 rounded-full text-[10px] font-mono text-dark-charcoal/60">
              {activeActivity === "box" 
                ? "Box Breathing: 4s Inhale • 4s Hold • 4s Exhale • 4s Pause" 
                : "Andrew Weil: 4s Inhale • 7s Hold • 8s Exhale • Loop"
              }
            </div>

            {/* Controls */}
            <div className="flex items-center gap-4">
              <button
                id="btn-breathing-control-toggle"
                onClick={handleBreathingToggle}
                className={`p-3 rounded-full flex items-center justify-center outline-none transition-all cursor-pointer hover:scale-105 active:scale-95 ${
                  isBreathingActive
                    ? "bg-violet-900/40 text-dark-charcoal border border-violet-500/20 hover:bg-violet-900/60"
                    : "bg-cyan-500 text-warm-bg hover:bg-cyan-400 shadow-[0_0_15px_rgba(61,209,216,0.5)] font-bold"
                }`}
                title={isBreathingActive ? "Pause" : "Start guidance"}
              >
                {isBreathingActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
              </button>

              <button
                id="btn-breathing-control-reset"
                onClick={handleBreathingReset}
                className="p-3 bg-violet-900/20 hover:bg-violet-900/40 border border-violet-800/30 text-dark-charcoal/80 rounded-full transition-all cursor-pointer"
                title="Reset timer"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>

            {breathCount > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 text-[10px] font-mono text-cyan-500 flex items-center gap-1.5 bg-cyan-950/20 border border-cyan-900/35 px-3 py-1 rounded-full"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-450" />
                <span>{breathCount} mindful cycle{breathCount > 1 ? "s" : ""} completed • Beautiful persistence</span>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* --- 5-4-3-2-1 SENSORY GROUNDING CONTENT DISPLAY --- */}
        {activeActivity === "grounding" && (
          <motion.div
            key="grounding-mode"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="p-6 rounded-3xl wellness-glass border-violet-500/15 flex flex-col gap-4 text-dark-charcoal"
          >
            {/* Header and steppers indicator */}
            <div className="flex items-center justify-between pb-2 border-b border-violet-900/10">
              <div className="flex items-center gap-2">
                <Heart className="w-4.5 h-4.5 text-cyan-400 animate-pulse animate-duration-1000" />
                <h4 className="font-serif text-sm font-bold text-dark-charcoal">5-4-3-2-1 Grounding Rule</h4>
              </div>
              <span className="text-[10px] font-mono font-bold bg-violet-950/30 px-2.5 py-0.5 rounded-full text-sage-green">
                {groundingStep < GROUNDING_STEPS.length ? `Step ${groundingStep + 1} of 5` : "Complete!"}
              </span>
            </div>

            {/* Step visualization bubble circles */}
            {groundingStep < GROUNDING_STEPS.length && (
              <div className="flex justify-between items-center px-1">
                {GROUNDING_STEPS.map((stepItem, index) => {
                  const isDone = index < groundingStep;
                  const isActiveStep = index === groundingStep;

                  return (
                    <button
                      key={stepItem.key}
                      id={`step-indicator-${stepItem.key}`}
                      onClick={() => setGroundingStep(index)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold border transition ${
                        isDone 
                          ? "bg-emerald-600 border-none text-white shadow-sm"
                          : isActiveStep 
                            ? "bg-cyan-500 border-cyan-400 text-warm-bg shadow-md shadow-cyan-400/25"
                            : "bg-violet-950/20 border-violet-900/10 text-dark-charcoal/40 hover:text-dark-charcoal"
                      }`}
                    >
                      {isDone ? "✓" : stepItem.count}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Stepper detail card */}
            <AnimatePresence mode="wait">
              {groundingStep < GROUNDING_STEPS.length ? (
                <motion.div
                  key={groundingStep}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-4"
                >
                  <div className="p-4 bg-violet-950/20 border border-violet-900/10 rounded-2xl flex items-start gap-3">
                    <div className="p-2.5 bg-violet-950/45 rounded-xl border border-violet-900/10 shrink-0">
                      {GROUNDING_STEPS[groundingStep].icon}
                    </div>
                    <div>
                      <h5 className="text-xs font-mono font-bold text-sage-green uppercase tracking-wider mb-0.5">
                        {GROUNDING_STEPS[groundingStep].title}
                      </h5>
                      <span className="text-[11px] text-dark-charcoal/75 font-sans leading-normal">
                        {GROUNDING_STEPS[groundingStep].instruction}
                      </span>
                    </div>
                  </div>

                  {/* Typing Checklist Boxes */}
                  <div className="space-y-2">
                    {Array.from({ length: GROUNDING_STEPS[groundingStep].count }).map((_, index) => {
                      const isChecked = groundingTicks[GROUNDING_STEPS[groundingStep].key as keyof typeof groundingTicks][index];
                      const val = groundingInputs[GROUNDING_STEPS[groundingStep].key as keyof typeof groundingInputs][index];

                      return (
                        <div 
                          key={index} 
                          className={`flex items-center gap-2 p-2 rounded-xl border transition duration-150 ${
                            isChecked || val.trim().length > 0
                              ? "bg-emerald-500/5 border-emerald-900/15"
                              : "bg-violet-950/5 border-violet-900/10"
                          }`}
                        >
                          <button
                            type="button"
                            id={`tick-checkbox-${GROUNDING_STEPS[groundingStep].key}-${index}`}
                            onClick={() => handleToggleTick(GROUNDING_STEPS[groundingStep].key, index)}
                            className={`w-5 h-5 rounded-md flex items-center justify-center border transition cursor-pointer shrink-0 ${
                              isChecked || val.trim().length > 0
                                ? "bg-emerald-600 border-none text-white shadow-sm"
                                : "border-violet-900/25 hover:border-violet-900/50"
                            }`}
                          >
                            {(isChecked || val.trim().length > 0) && <Check className="w-3.5 h-3.5 font-bold" />}
                          </button>

                          <input
                            type="text"
                            id={`input-grounding-${GROUNDING_STEPS[groundingStep].key}-${index}`}
                            value={val}
                            onChange={(e) => handleInputText(GROUNDING_STEPS[groundingStep].key, index, e.target.value)}
                            placeholder={index === 0 ? GROUNDING_STEPS[groundingStep].placeholder : `Something else you notice...`}
                            className="flex-1 bg-transparent border-none text-xs text-dark-charcoal outline-none placeholder-dark-charcoal/25 font-sans"
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && isCurrentGroundingStepFinished()) {
                                setGroundingStep(prev => prev + 1);
                              }
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Actions buttons */}
                  <div className="flex gap-2 pt-2 justify-between">
                    <button
                      type="button"
                      id="btn-grounding-skip-task"
                      onClick={forceCompleteStep}
                      className="px-3 py-2 border border-violet-900/15 text-[10px] text-dark-charcoal/60 rounded-xl transition hover:bg-violet-950/15 cursor-pointer font-sans"
                    >
                      Skip step
                    </button>

                    <button
                      type="button"
                      id="btn-grounding-next-task"
                      onClick={() => setGroundingStep(prev => prev + 1)}
                      disabled={!isCurrentGroundingStepFinished()}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:scale-100 disabled:cursor-not-allowed hover:scale-[1.02] text-white text-[11px] font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>Continue</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="complete"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-5 bg-emerald-500/10 border border-emerald-900/10 rounded-2xl flex flex-col items-center text-center gap-4 animate-fadeIn"
                >
                  <div className="w-12 h-12 bg-emerald-500/20 border border-emerald-500/20 rounded-full flex items-center justify-center text-2xl shadow-sm">
                    🍵
                  </div>

                  <div className="space-y-1">
                    <h5 className="font-serif text-sm font-bold text-dark-charcoal">Grounding Cycle Complete!</h5>
                    <p className="text-[11px] text-dark-charcoal/70 leading-normal max-w-sm font-sans">
                      Splendid persistence. By pausing your stream of worries and naming real-world coordinates, you have lowered cortisol feedback loops. You are back here, anchored safely in the present moment.
                    </p>
                  </div>

                  {/* Review inputs summary display */}
                  <div className="w-full bg-violet-950/15 p-3 rounded-xl text-[10px] text-left text-dark-charcoal/80 space-y-2 mt-1">
                    <h6 className="font-mono text-[9px] uppercase tracking-wider text-sage-green font-bold border-b border-violet-900/10 pb-1">
                      Your Sensed Coordinates
                    </h6>
                    <div className="grid grid-cols-2 gap-2 text-[10px] leading-tight">
                      <div>
                        <span className="font-bold">See ({groundingInputs.see.filter(t => t.trim()).length || "all"})</span>
                        <p className="text-[9px] text-dark-charcoal/60 italic truncate mt-0.5">
                          {groundingInputs.see.filter(t => t.trim()).join(", ") || "Objects acknowledged"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold">Touch ({groundingInputs.touch.filter(t => t.trim()).length || "all"})</span>
                        <p className="text-[9px] text-dark-charcoal/60 italic truncate mt-0.5">
                          {groundingInputs.touch.filter(t => t.trim()).join(", ") || "Sensations logged"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold">Hear ({groundingInputs.hear.filter(t => t.trim()).length || "all"})</span>
                        <p className="text-[9px] text-dark-charcoal/60 italic truncate mt-0.5">
                          {groundingInputs.hear.filter(t => t.trim()).join(", ") || "Background sounds mapped"}
                        </p>
                      </div>
                      <div>
                        <span className="font-bold">Smell ({groundingInputs.smell.filter(t => t.trim()).length || "all"})</span>
                        <p className="text-[9px] text-dark-charcoal/60 italic truncate mt-0.5">
                          {groundingInputs.smell.filter(t => t.trim()).join(", ") || "Aromas details noted"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 w-full pt-1">
                    <button
                      type="button"
                      id="btn-grounding-complete-restart"
                      onClick={restartGrounding}
                      className="flex-1 py-2 border border-violet-900/15 text-[10px] text-dark-charcoal/70 rounded-xl transition hover:bg-violet-950/15 cursor-pointer font-bold font-sans"
                    >
                      Run Fresh Cycle
                    </button>
                    
                    <button
                      type="button"
                      id="btn-grounding-complete-back-box"
                      onClick={() => handleActivityChange("box")}
                      className="flex-1 py-2 bg-cyan-700 hover:bg-cyan-600 text-warm-bg text-[10px] font-bold rounded-xl transition cursor-pointer"
                    >
                      Go to Box Breathing
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
