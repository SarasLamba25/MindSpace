import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { UserProfile } from "./types";
import { COMPANION_ARCHETYPES, STORAGE_KEYS, type TabId } from "./constants";
import { usePersistentState } from "./hooks/usePersistentState";
import { useChat } from "./hooks/useChat";
import { useGoogleSheets } from "./hooks/useGoogleSheets";
import { buildNotes, downloadText } from "./lib/export";
import { DEFAULT_PERIOD, cycleStats, isPeriodCareEnabled, normalizePeriod, phaseOn, todayISO } from "./lib/cycle";
import { getReliefSuggestions } from "./lib/relief";
import { loadString, saveString } from "./lib/storage";
import Header from "./components/Header";
import SignInView from "./components/SignInView";
import ChatPanel from "./components/ChatPanel";
import TabBar from "./components/TabBar";
import PeriodPanel from "./components/PeriodPanel";
import ReliefPanel from "./components/ReliefPanel";
import SheetsPanel from "./components/SheetsPanel";
import BreathingWidget from "./components/BreathingWidget";
import EmotionalInsightsDashboard from "./components/EmotionalInsightsDashboard";
import DistressForecastCard from "./components/DistressForecastCard";
import SafetyProtocols from "./components/SafetyProtocols";

const DEFAULT_PROFILE: UserProfile = { name: "Caring Friend", avatar: "🦊", signedIn: false, interests: ["Music", "Reading", "Nature Walk"], periodCareEnabled: false };

const archetypeFor = (name: string) => COMPANION_ARCHETYPES.find((a) => a.name === name) ?? COMPANION_ARCHETYPES[0];

export default function App() {
  const [profile, setProfile] = usePersistentState<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
  const [period, setPeriod] = usePersistentState(STORAGE_KEYS.period, DEFAULT_PERIOD, normalizePeriod);
  const [companionName, setCompanionName] = useState(() => loadString(STORAGE_KEYS.companionName, COMPANION_ARCHETYPES[0].name));
  const [companionAvatar, setCompanionAvatar] = useState(() => loadString(STORAGE_KEYS.companionAvatar, COMPANION_ARCHETYPES[0].icon));
  const [activeTab, setActiveTab] = useState<TabId>("insights");

  const periodCareOn = isPeriodCareEnabled(profile.periodCareEnabled, period);

  // Turning it off hides the feature but keeps the saved data, so turning it back on loses nothing.
  const setPeriodCare = (on: boolean) => {
    setProfile({ ...profile, periodCareEnabled: on });
    setPeriod({ ...period, isActive: on });
    if (!on && activeTab === "period") setActiveTab("insights");
  };

  // Only the phase name is shared, and only if the user opted in.
  const cyclePhase = useMemo(
    () => (periodCareOn && period.shareWithCompanion ? phaseOn(period, todayISO(), cycleStats(period))?.phase : undefined),
    [period, periodCareOn]
  );
  const chat = useChat(archetypeFor(companionName).greeting, cyclePhase);
  const sheets = useGoogleSheets();

  const chooseCompanion = (name: string, avatar: string) => {
    setCompanionName(name);
    setCompanionAvatar(avatar);
    saveString(STORAGE_KEYS.companionName, name);
    saveString(STORAGE_KEYS.companionAvatar, avatar);
  };

  const signIn = () => {
    setProfile({ ...profile, signedIn: true });
    chat.reset(`Hi ${profile.name}. ${archetypeFor(companionName).greeting}`);
  };

  const signOut = () => {
    if (!window.confirm("Are you sure you want to sign out and clear your current companion session?")) return;
    setProfile({ ...profile, signedIn: false });
    chat.reset(COMPANION_ARCHETYPES[0].greeting);
  };

  const latest = useMemo(() => [...chat.messages].reverse().find((m) => m.role === "model" && m.analysis)?.analysis, [chat.messages]);
  const suggestions = useMemo(
    () => getReliefSuggestions(profile.interests, latest?.tone ?? "calm", latest?.distress ?? 30),
    [profile.interests, latest]
  );

  const exportNotes = () => {
    const slug = profile.name.toLowerCase().replace(/\s+/g, "_");
    downloadText(`mindspace_wellness_notes_${slug}.txt`, buildNotes(chat.messages, profile, companionName, companionAvatar, period));
  };

  const syncSheets = () =>
    sheets.sync({ userName: profile.name, messages: chat.messages, companionName, period });

  const tabMotion = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.15 } };

  return (
    <div className="min-h-screen bg-warm-bg text-dark-charcoal font-sans flex flex-col justify-between selection:bg-rose-800 selection:text-white relative">
      <div className="fixed top-1/4 right-[10%] w-[450px] h-[450px] bg-sage-green/5 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-10 left-[15%] w-[400px] h-[400px] bg-earth-clay/3 rounded-full blur-[120px] pointer-events-none z-0" />

      <Header profile={profile} onSignOut={signOut} />

      <AnimatePresence mode="wait">
        {!profile.signedIn ? (
          <SignInView
            key="signin"
            profile={profile}
            onProfileChange={setProfile}
            companionName={companionName}
            onCompanionChange={chooseCompanion}
            periodCareOn={periodCareOn}
            onPeriodCareChange={setPeriodCare}
            onSubmit={signIn}
          />
        ) : (
          <motion.main
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 z-10 items-stretch"
          >
            <ChatPanel
              messages={chat.messages}
              userName={profile.name}
              companionName={companionName}
              companionAvatar={companionAvatar}
              isLoading={chat.isLoading}
              apiError={chat.apiError}
              crisis={chat.crisis}
              onSend={chat.send}
              onRetry={chat.retry}
              onExport={exportNotes}
              onOpenSafety={() => setActiveTab("safety")}
            />

            <section className="lg:col-span-5 flex flex-col gap-6">
              <TabBar
                active={activeTab}
                onChange={setActiveTab}
                periodCareOn={periodCareOn}
                onAddPeriodCare={() => {
                  setPeriodCare(true);
                  setActiveTab("period");
                }}
              />

              <div className="flex-1">
                <AnimatePresence mode="wait">
                  {activeTab === "insights" && (
                    <motion.div key="insights" {...tabMotion} className="flex flex-col gap-4">
                      <DistressForecastCard messages={chat.messages} />
                      <EmotionalInsightsDashboard messages={chat.messages} />
                    </motion.div>
                  )}
                  {activeTab === "period" && periodCareOn && (
                    <PeriodPanel key="period" data={period} onChange={setPeriod} messages={chat.messages} interests={profile.interests} onHide={() => setPeriodCare(false)} />
                  )}
                  {activeTab === "relief" && <ReliefPanel key="relief" suggestions={suggestions} />}
                  {activeTab === "breathing" && (
                    <motion.div key="breathing" {...tabMotion}>
                      <BreathingWidget />
                    </motion.div>
                  )}
                  {activeTab === "sheets" && <SheetsPanel key="sheets" sheets={sheets} empty={chat.messages.length === 0} onSync={syncSheets} />}
                  {activeTab === "safety" && (
                    <motion.div key="safety" {...tabMotion}>
                      <SafetyProtocols />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="p-4 bg-violet-950/10 border border-violet-900/25 rounded-2xl text-[10px] text-dark-charcoal/40 leading-relaxed font-sans italic">
                MindSpace is a non-clinical, supportive wellness companion. This application is designed for reflection, self-compassion, and quiet comfort. It does not replace professional medical or psychiatric care; please obtain professional advice if you are in high distress.
              </div>
            </section>
          </motion.main>
        )}
      </AnimatePresence>

      <footer className="border-t border-violet-900/40 bg-warm-bg/40 py-4 px-6 text-center text-[11px] text-dark-charcoal/40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-1.5 font-sans">
          <span>MindSpace Care • Fully Private & Persistent Locally</span>
          <span className="font-mono text-cyan-400">"Be gentle with your mind today."</span>
        </div>
      </footer>
    </div>
  );
}
