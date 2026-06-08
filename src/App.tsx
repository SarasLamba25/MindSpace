import { useState, useEffect, useRef, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Message, UserProfile, MenstrualCycle } from "./types";
import BreathingWidget from "./components/BreathingWidget";
import EmotionalInsightsDashboard from "./components/EmotionalInsightsDashboard";
import SafetyProtocols from "./components/SafetyProtocols";
import { 
  Heart, 
  Send, 
  Sparkles, 
  Trash2, 
  Compass, 
  Activity, 
  ShieldAlert, 
  Feather, 
  Brain,
  Calendar,
  User,
  LogOut,
  FolderDown,
  Info,
  ChevronRight,
  HelpCircle,
  TrendingUp,
  MapPin,
  RefreshCw,
  Clock,
  FileSpreadsheet,
  Link,
  CheckCircle,
  AlertCircle
} from "lucide-react";

// List of available reassuring human companion archetypes
const COMPANION_ARCHETYPES = [
  { name: "Supportive Partner", desc: "A down-to-earth assistant who validates your feelings and stands right beside you.", icon: "☕", greeting: "Hey there. I'm so glad you decided to sit down and share with me today. I'm right here to listen, validate, and help you sort through any stress or challenges you might be carrying. How has your day really been going?" },
  { name: "Compassionate Mentor", desc: "A calm, gentle mentor focused on thoughtful guidance and clear reflections.", icon: "🍵", greeting: "Welcome in. Please take a comfortable pause. I am right here with you to listen carefully, share some warm, practical perspectives, and hold safe space. What has been on your mind lately?" },
  { name: "Caring Listener", desc: "A completely non-judgmental, warm presence who is always cheering in your corner.", icon: "🌿", greeting: "Hi! This is your quiet space to unpack whatever is weighing you down, or just talk about your day. I am happy to listen and keep you company. How are you feeling right now?" }
];

const COMPANION_AVATARS = ["☕", "🍵", "🌿", "🦊", "🌸", "🎨"];

export default function App() {
  // Authentication & Profile States
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: "Caring Friend",
    avatar: "🦊",
    signedIn: false,
    interests: ["Music", "Reading", "Nature Walk"]
  });

  const [companionName, setCompanionName] = useState<string>("Supportive Partner");
  const [companionAvatar, setCompanionAvatar] = useState<string>("☕");

  // Conversation States
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"insights" | "period" | "relief" | "breathing" | "safety" | "sheets">("insights");
  const [apiError, setApiError] = useState<string | null>(null);

  // Google Sheets Integration States
  const [sheetsConfigLoaded, setSheetsConfigLoaded] = useState<boolean>(false);
  const [sheetsKeysMissing, setSheetsKeysMissing] = useState<boolean>(false);
  const [sheetsToken, setSheetsToken] = useState<string | null>(null);
  const [sheetsRefreshToken, setSheetsRefreshToken] = useState<string | null>(null);
  const [sheetsExpiresAt, setSheetsExpiresAt] = useState<number>(0);
  const [sheetsSpreadsheetId, setSheetsSpreadsheetId] = useState<string>("");
  const [isSyncingGSheets, setIsSyncingGSheets] = useState<boolean>(false);
  const [gSheetsSyncSuccess, setGSheetsSyncSuccess] = useState<boolean>(false);
  const [gSheetsSyncError, setGSheetsSyncError] = useState<string | null>(null);
  const [gSheetsLastSynced, setGSheetsLastSynced] = useState<string | null>(null);

  // Menstrual Cycle State
  const [menstrualData, setMenstrualData] = useState<MenstrualCycle>({
    isActive: false,
    lastDate: new Date().toISOString().split('T')[0],
    cycleLength: 28,
    periodDuration: 5,
    loggedSymptoms: []
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load state from localStorage on mount
  useEffect(() => {
    // 1. Profile Load
    const savedProfile = localStorage.getItem("mindspace_profile_v2");
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile);
        setUserProfile(parsed);
      } catch (e) {
        console.error("Failed to parse local profile:", e);
      }
    }

    // 2. Companion Choice Load
    const savedCompanionName = localStorage.getItem("mindspace_companion_name_v2") || "Supportive Partner";
    const savedCompanionAvatar = localStorage.getItem("mindspace_companion_avatar_v2") || "☕";
    setCompanionName(savedCompanionName);
    setCompanionAvatar(savedCompanionAvatar);

    // 3. Menstrual Hub Load
    const savedPeriods = localStorage.getItem("mindspace_period_v2");
    if (savedPeriods) {
      try {
        const parsed = JSON.parse(savedPeriods);
        setMenstrualData(parsed);
      } catch (e) {
        console.error("Failed to parse local period tracking:", e);
      }
    }

    // 4. Conversational History Load
    const savedChats = localStorage.getItem("mindspace_chats_v2");
    let hasLoadedChats = false;
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          hasLoadedChats = true;
        }
      } catch (e) {
        console.error("Failed to parse local chats:", e);
      }
    }

    if (!hasLoadedChats) {
      // Default Greeting fallback based on chosen companion archetype
      const selectedArch = COMPANION_ARCHETYPES.find(arch => arch.name === savedCompanionName) || COMPANION_ARCHETYPES[0];
      setMessages([
        {
          id: "initial-greet",
          role: "model",
          text: selectedArch.greeting,
          timestamp: new Date().toISOString(),
        },
      ]);
    }

    // 5. Google Sheets Integration Load
    const savedSheetsToken = localStorage.getItem("mindspace_sheets_token");
    const savedSheetsRefreshToken = localStorage.getItem("mindspace_sheets_refresh_token");
    const savedSheetsExpiresAt = localStorage.getItem("mindspace_sheets_expires_at");
    const savedSpreadsheetId = localStorage.getItem("mindspace_sheets_spreadsheet_id");
    const savedLastSynced = localStorage.getItem("mindspace_sheets_last_synced");

    if (savedSheetsToken) setSheetsToken(savedSheetsToken);
    if (savedSheetsRefreshToken) setSheetsRefreshToken(savedSheetsRefreshToken);
    if (savedSheetsExpiresAt) setSheetsExpiresAt(Number(savedSheetsExpiresAt));
    if (savedSpreadsheetId) setSheetsSpreadsheetId(savedSpreadsheetId);
    if (savedLastSynced) setGSheetsLastSynced(savedLastSynced);

    // Initial check for Google credentials presence
    fetch("/api/auth/google/url")
      .then((res) => res.json())
      .then((data) => {
        setSheetsConfigLoaded(true);
        if (data.missingKeys) {
          setSheetsKeysMissing(true);
        } else {
          setSheetsKeysMissing(false);
        }
      })
      .catch((err) => {
        console.error("Failed to check Google OAuth configuration:", err);
        setSheetsConfigLoaded(true);
      });
  }, []);

  // Save states helper functions
  const saveProfile = (updatedProfile: UserProfile) => {
    setUserProfile(updatedProfile);
    localStorage.setItem("mindspace_profile_v2", JSON.stringify(updatedProfile));
  };

  const saveCompanionSelection = (name: string, avatar: string) => {
    setCompanionName(name);
    setCompanionAvatar(avatar);
    localStorage.setItem("mindspace_companion_name_v2", name);
    localStorage.setItem("mindspace_companion_avatar_v2", avatar);
  };

  const savePeriodSystem = (updatedPeriod: MenstrualCycle) => {
    setMenstrualData(updatedPeriod);
    localStorage.setItem("mindspace_period_v2", JSON.stringify(updatedPeriod));
  };

  const saveChats = (newMessages: Message[]) => {
    setMessages(newMessages);
    localStorage.setItem("mindspace_chats_v2", JSON.stringify(newMessages));
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userText = inputText.trim();
    setInputText("");
    setApiError(null);

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      text: userText,
      timestamp: new Date().toISOString(),
    };

    const updatedHistory = [...messages, userMessage];
    saveChats(updatedHistory);
    setIsLoading(true);

    try {
      // Map history down to payload
      const payloadHistory = updatedHistory.map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatHistory: payloadHistory }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error (Code: ${res.status})`);
      }

      const data = await res.json();

      const modelMessage: Message = {
        id: `model-${Date.now()}`,
        role: "model",
        text: data.text,
        timestamp: new Date().toISOString(),
        analysis: data.analysis, // Contains extended analysis fields
      };

      saveChats([...updatedHistory, modelMessage]);
    } catch (err: any) {
      console.error("Chat API error:", err);
      setApiError(err.message || "Connection temporarily interrupted. Please click the button below to retry.");
    } finally {
      setIsLoading(false);
    }
  };

  // Sign-In execution simulator
  const handleSignIn = (e: FormEvent) => {
    e.preventDefault();
    const updated = { ...userProfile, signedIn: true };
    saveProfile(updated);

    // Swap starting greeting text to reflect personalized name and selected companion guide
    const guideGreeting = COMPANION_ARCHETYPES.find(arch => arch.name === companionName)?.greeting || COMPANION_ARCHETYPES[0].greeting;
    const personalizedGreet = `Hi ${updated.name}. ${guideGreeting}`;
    saveChats([
      {
        id: `initial-personalized-${Date.now()}`,
        role: "model",
        text: personalizedGreet,
        timestamp: new Date().toISOString()
      }
    ]);
  };

  const handleSignOut = () => {
    if (window.confirm("Are you sure you want to sign out and clear your current companion session?")) {
      const resetProfile = { ...userProfile, signedIn: false };
      saveProfile(resetProfile);
      saveChats([
        {
          id: `initial-${Date.now()}`,
          role: "model",
          text: COMPANION_ARCHETYPES[0].greeting,
          timestamp: new Date().toISOString()
        }
      ]);
    }
  };

  // Google Sheets Helper: token check and refresh
  const getValidSheetsToken = async (): Promise<string | null> => {
    if (!sheetsToken) return null;

    const isExpired = Date.now() + 120000 >= sheetsExpiresAt;
    if (!isExpired) {
      return sheetsToken;
    }

    if (sheetsRefreshToken) {
      try {
        console.log("Refreshing Google Sheets OAuth access token...");
        const res = await fetch("/api/auth/google/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: sheetsRefreshToken }),
        });
        if (res.ok) {
          const data = await res.json();
          const newExpiresAt = Date.now() + data.expiresIn * 1000;
          setSheetsToken(data.accessToken);
          setSheetsExpiresAt(newExpiresAt);
          localStorage.setItem("mindspace_sheets_token", data.accessToken);
          localStorage.setItem("mindspace_sheets_expires_at", String(newExpiresAt));
          return data.accessToken;
        }
      } catch (e) {
        console.error("Token refresh failed:", e);
      }
    }

    handleDisconnectGSheets();
    return null;
  };

  // Connect Google Sheets by opening a popup to our backend auth Url
  const handleConnectGSheets = async () => {
    try {
      setGSheetsSyncError(null);
      const res = await fetch("/api/auth/google/url");
      const data = await res.json();

      if (data.missingKeys) {
        setSheetsKeysMissing(true);
        alert("Google Sheets integration API credentials are not configured in your AI Studio Workspace. See instructions in the Google Sheets Sync tab.");
        return;
      }

      if (!data.url) {
        throw new Error("Invalid OAuth URL returned by backend.");
      }

      // Open OAuth popup centered
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;
      const authWindow = window.open(
        data.url,
        "google_sheets_auth_popup",
        `width=${width},height=${height},left=${left},top=${top}`
      );

      if (!authWindow) {
        alert("Popup window was blocked by your browser. Please allow popups to connect with Google.");
      }
    } catch (e: any) {
      console.error("Failed to connect GSheets:", e);
      setGSheetsSyncError(e.message || "Could not launch Google Sign-In pop-up.");
    }
  };

  // Listen to postMessage event from the popup redirect page
  useEffect(() => {
    const handleGoogleAuthMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith(".run.app") && !origin.includes("localhost")) {
        return;
      }

      if (event.data?.type === "GOOGLE_AUTH_SUCCESS") {
        const { accessToken, refreshToken, expiresIn, timestamp } = event.data.payload;
        const expiresAt = timestamp + expiresIn * 1000;

        setSheetsToken(accessToken);
        if (refreshToken) setSheetsRefreshToken(refreshToken);
        setSheetsExpiresAt(expiresAt);

        localStorage.setItem("mindspace_sheets_token", accessToken);
        if (refreshToken) localStorage.setItem("mindspace_sheets_refresh_token", refreshToken);
        localStorage.setItem("mindspace_sheets_expires_at", String(expiresAt));

        setGSheetsSyncSuccess(true);
        setTimeout(() => setGSheetsSyncSuccess(false), 3000);
      }
    };

    window.addEventListener("message", handleGoogleAuthMessage);
    return () => window.removeEventListener("message", handleGoogleAuthMessage);
  }, [sheetsRefreshToken]);

  const handleDisconnectGSheets = () => {
    setSheetsToken(null);
    setSheetsRefreshToken(null);
    setSheetsExpiresAt(0);
    setSheetsSpreadsheetId("");
    setGSheetsLastSynced(null);

    localStorage.removeItem("mindspace_sheets_token");
    localStorage.removeItem("mindspace_sheets_refresh_token");
    localStorage.removeItem("mindspace_sheets_expires_at");
    localStorage.removeItem("mindspace_sheets_spreadsheet_id");
    localStorage.removeItem("mindspace_sheets_last_synced");
  };

  // Full Sheets Sync Execution
  const handleSyncGSheets = async () => {
    if (isSyncingGSheets) return;
    setIsSyncingGSheets(true);
    setGSheetsSyncError(null);
    setGSheetsSyncSuccess(false);

    try {
      const validToken = await getValidSheetsToken();
      if (!validToken) {
        throw new Error("You are not connected to Google yet. Please link your account first.");
      }

      // Dynamically load the sheets sync helpers to keep general code bundle weight light
      const { createMindSpaceSpreadsheet, syncDataToSpreadsheet } = await import("./lib/sheets");

      let targetSpreadsheetId = sheetsSpreadsheetId.trim();
      if (!targetSpreadsheetId) {
        console.log("Spawining a new Google Sheet...");
        targetSpreadsheetId = await createMindSpaceSpreadsheet(validToken, userProfile.name);
        setSheetsSpreadsheetId(targetSpreadsheetId);
        localStorage.setItem("mindspace_sheets_spreadsheet_id", targetSpreadsheetId);
      }

      await syncDataToSpreadsheet(
        validToken,
        targetSpreadsheetId,
        messages,
        companionName,
        menstrualData
      );

      const stamp = new Date().toLocaleString();
      setGSheetsLastSynced(stamp);
      localStorage.setItem("mindspace_sheets_last_synced", stamp);
      setGSheetsSyncSuccess(true);
    } catch (e: any) {
      console.error("Synchronization error:", e);
      setGSheetsSyncError(e.message || "An unexpected error occurred during Google Sheets upload.");
    } finally {
      setIsSyncingGSheets(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to wipe all chat data and diagnostic history? This resets your profile landscape.")) {
      const resetMessages: Message[] = [
        {
          id: `greet-${Date.now()}`,
          role: "model",
          text: `I am ready for a fresh start, ${userProfile.name}. Whenever you're ready to share, I am here to listen.`,
          timestamp: new Date().toISOString(),
        },
      ];
      saveChats(resetMessages);
      setApiError(null);
    }
  };

  // Export / Notes custodial system
  // We format a full note file and trigger a standard text blob download, keeping it completely persistent for them.
  const handleExportNotes = () => {
    if (messages.length === 0) return;

    let notesOutput = `================================================
MINDSPACE PERSONAL WELLNESS JOURNAL
================================================
Generated Stamp : ${new Date().toLocaleString()}
User Name       : ${userProfile.name}
Interests       : ${userProfile.interests.join(", ")}
Companion Guide : ${companionName} (${companionAvatar})
Active Period   : ${menstrualData.isActive ? `Logged (Last Start: ${menstrualData.lastDate})` : "Not currently active"}
================================================

COGNITIVE CLIMATE TIMELINE SUMMARY:
------------------------------------------------`;

    const timelineWithAnalysis = messages.filter(m => m.role === 'model' && m.analysis);
    if (timelineWithAnalysis.length > 0) {
      timelineWithAnalysis.forEach((m, idx) => {
        const a = m.analysis!;
        notesOutput += `\n[Wellness Entry #${idx + 1}]
Sensed Tone: ${a.tone} | Sensed Distress: ${a.distress}% | Openness: ${a.openness}% | Wellbeing Score: ${a.happinessPoints} pts
Cognitive Pattern: ${a.cognitivePattern || "Grounded Reflection"}
Theme: ${a.theme}
Personal Insight: ${a.insight}
`;
      });
    } else {
      notesOutput += `\n(No wellness markers compiled in this channel yet.)\n`;
    }

    notesOutput += `\n================================================
CHATS LOG HISTORY TRANSCRIPT:
================================================\n`;

    messages.forEach((m) => {
      notesOutput += `\n[${new Date(m.timestamp).toLocaleString()}] ${m.role === 'user' ? userProfile.name : companionName}:
${m.text}
------------------------------------------------`;
    });

    notesOutput += `\n\n================================================
Take care of yourself. You are never alone; there is always support.
================================================`;

    const blob = new Blob([notesOutput], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mindspace_wellness_notes_${userProfile.name.toLowerCase().replace(/\s+/g, "_")}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSymptom = (sym: string) => {
    const list = [...menstrualData.loggedSymptoms];
    if (list.includes(sym)) {
      const idx = list.indexOf(sym);
      list.splice(idx, 1);
    } else {
      list.push(sym);
    }
    savePeriodSystem({ ...menstrualData, loggedSymptoms: list });
  };

  // Interest based calming suggestions selector
  const handleToggleInterest = (interest: string) => {
    const list = [...userProfile.interests];
    if (list.includes(interest)) {
      list.splice(list.indexOf(interest), 1);
    } else {
      list.push(interest);
    }
    saveProfile({ ...userProfile, interests: list });
  };

  const AVAILABLE_INTERESTS = ["Music", "Reading", "Nature Walk", "Gardening", "Art", "Gaming", "Yoga"];

  // Core logic to match INTERESTS + EMOTIONAL STATE for relief plan
  const getInterestSuggestions = () => {
    const currentAnalysis = messages.filter(m => m.role === "model" && m.analysis && m.analysis.tone).map(m => m.analysis).pop();
    const tone = currentAnalysis?.tone.toLowerCase() || "calm";
    const distress = currentAnalysis?.distress || 30;

    const recommendations: { title: string; desc: string; type: string }[] = [];

    userProfile.interests.forEach(interest => {
      if (interest === "Music") {
        if (tone === "anxious" || distress > 60) {
          recommendations.push({
            type: "Music 🎵",
            title: "Soothing Acoustic Chords",
            desc: "Listen to cozy acoustic guitar loops or gentle light woodwind sounds. Close your eyes and let your breathing slow down naturally."
          });
        } else {
          recommendations.push({
            type: "Music 🎵",
            title: "Warm Acoustic Lofi Journey",
            desc: "Put on some warm, simple acoustic lofi beats to keep your flow bright, light, and comfortable."
          });
        }
      }
      if (interest === "Reading") {
        if (tone === "sad") {
          recommendations.push({
            type: "Reading 📖",
            title: "Cozy Contemporary Stories",
            desc: "Read a short, comforting memoir or piece of realistic fiction. It helps shift focus and gives clean emotional comfort."
          });
        } else {
          recommendations.push({
            type: "Reading 📖",
            title: "Light Historical Essays",
            desc: "Explore a relaxing chapter of historical journals or nature writing. Step away from immediate thoughts with a fresh topic."
          });
        }
      }
      if (interest === "Nature Walk") {
        recommendations.push({
          type: "Nature Walk 🌲",
          title: "Fresh Air Reset",
          desc: "Step outside for a few minutes. Focus on the fresh air, the solid feel of the ground, and let your body reset."
        });
      }
      if (interest === "Gardening") {
        recommendations.push({
          type: "Gardening 🌱",
          title: "Tactile Plant Care",
          desc: "Water your domestic plants, mist their leaves, or prune dry twigs. Grounding your hands in living soil is deeply centering."
        });
      }
      if (interest === "Art") {
        if (tone === "angry" || distress > 70) {
          recommendations.push({
            type: "Art 🎨",
            title: "Pencil Scribble & Discard",
            desc: "Grab a sheet of paper and scribble your heaviest frustrations with a charcoal or dark pencil, then crumble and recycle it as a release."
          });
        } else {
          recommendations.push({
            type: "Art 🎨",
            title: "Mandala Drawing",
            desc: "Draw simple concentric circles or soft, repeating organic patterns. Lose your focus in rhythmic pencil work."
          });
        }
      }
      if (interest === "Gaming") {
        recommendations.push({
          type: "Gaming 🎮",
          title: "Peaceful Simulator Session",
          desc: "Open a relaxing simulator (like sky, farming games, or gentle town-builder apps). Engage in simple, warm loops of crafting."
        });
      }
      if (interest === "Yoga") {
        recommendations.push({
          type: "Yoga 🧘‍♀️",
          title: "Warm Shoulder & Neck Stretch",
          desc: "Do 3 simple neck rolls and shoulder movements. Let go of physical tension accumulated in your body."
        });
      }
    });

    if (recommendations.length === 0) {
      recommendations.push({
        type: "MindSpace Guide ☕",
        title: "Dynamic routine setup",
        desc: "You haven't designated interest anchors yet! Go to the checklist tab and add gardening, music, or art to align your relaxation rituals dynamically."
      });
    }

    return recommendations;
  };

  return (
    <div className="min-h-screen bg-warm-bg text-dark-charcoal font-sans flex flex-col justify-between selection:bg-rose-800 selection:text-white relative">
      
      {/* Decent, gentle ambient backdrop shades */}
      <div className="fixed top-1/4 right-[10%] w-[450px] h-[450px] bg-sage-green/5 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-10 left-[15%] w-[400px] h-[400px] bg-earth-clay/3 rounded-full blur-[120px] pointer-events-none z-0" />

      {/* Primary Header */}
      <header className="border-b border-violet-900/10 bg-warm-bg/40 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          
          {/* Logo brand */}
          <div className="flex items-center gap-3">
            <div className="relative p-2.5 bg-violet-950/5 text-sage-green rounded-2xl border border-violet-900/10 flex items-center justify-center">
              <Compass className="w-5 h-5 text-sage-green/80" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-bold text-dark-charcoal tracking-tight">MindSpace</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-violet-100 border border-violet-900/10 rounded-full text-sage-green tracking-wider font-semibold">v2.5 Self-Compassion Hub</span>
              </div>
              <p className="text-xs text-dark-charcoal/60 font-sans tracking-wide">Your Grounded Daily Space for Reflection & Comfort</p>
            </div>
          </div>

          {/* User Signout or Status Area */}
          <div className="flex items-center gap-4">
            {userProfile.signedIn && (
              <div id="btn-user-avatar-badge" className="flex items-center gap-2 bg-violet-950/5 border border-violet-900/10 px-3.5 py-1.5 rounded-full">
                <span className="text-lg">{userProfile.avatar}</span>
                <span className="text-xs font-serif font-semibold text-dark-charcoal hidden sm:inline">{userProfile.name}</span>
                <span className="text-[10px] font-mono text-honey-gold bg-amber-950/10 border border-amber-900/10 px-2 py-0.2 rounded-full font-bold">100 HP</span>
              </div>
            )}

            {userProfile.signedIn && (
              <button
                id="btn-profile-signout"
                onClick={handleSignOut}
                className="p-2 bg-violet-950/5 border border-violet-900/10 text-dark-charcoal/80 hover:text-red-600 hover:border-red-900/20 rounded-xl transition"
                title="Disconnect your identity"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Landing Sign-In view or Full Companion application panel */}
      <AnimatePresence mode="wait">
        {!userProfile.signedIn ? (
          <motion.main 
            key="signin-portal"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex items-center justify-center px-4 py-16 z-10"
          >
            <div id="signin-card" className="w-full max-w-xl p-8 rounded-3xl wellness-glass border-violet-500/10 shadow-xl relative">
              <div className="absolute top-0 right-0 w-48 h-48 bg-sage-green/5 rounded-full blur-3xl pointer-events-none" />

              <div className="text-center mb-8">
                <div className="inline-block p-4 bg-violet-950/5 border border-violet-900/10 rounded-full mb-3 text-3xl">
                  🏡
                </div>
                <h2 className="font-serif text-2xl font-bold text-dark-charcoal">Begin Your Daily Caring Space</h2>
                <p className="text-xs text-dark-charcoal/70 mt-1.5 max-w-md mx-auto leading-relaxed">
                  MindSpace is your personal, private, non-clinical portal. Customize your supportive companion voice and sign in to access emotional metrics, menstrual health tools, and interest-based routines.
                </p>
              </div>

              <form onSubmit={handleSignIn} className="space-y-6">
                
                {/* Traveler profile detail input */}
                <div>
                  <label className="block text-xs font-mono text-sage-green uppercase tracking-widest mb-2 font-bold">Your Name</label>
                  <div className="flex gap-2">
                    <select
                      value={userProfile.avatar}
                      onChange={(e) => saveProfile({ ...userProfile, avatar: e.target.value })}
                      className="p-3 bg-violet-950/5 border border-violet-900/10 rounded-xl text-dark-charcoal outline-none text-xl"
                    >
                      {COMPANION_AVATARS.map((av) => (
                        <option key={av} value={av}>{av}</option>
                      ))}
                    </select>
                    <input
                      required
                      type="text"
                      id="inp-signin-username"
                      value={userProfile.name}
                      onChange={(e) => saveProfile({ ...userProfile, name: e.target.value })}
                      placeholder="Enter your name..."
                      className="w-full p-3 bg-violet-950/5 border border-violet-900/10 rounded-xl text-dark-charcoal outline-none text-sm placeholder:text-dark-charcoal/35 focus:border-sage-green/45"
                    />
                  </div>
                </div>

                {/* Companion Archetype Customizer */}
                <div>
                  <label className="block text-xs font-mono text-sage-green uppercase tracking-widest mb-3 font-bold">Choose Your Companion Voice</label>
                  <div className="grid grid-cols-1 gap-3">
                    {COMPANION_ARCHETYPES.map((arch) => (
                      <button
                        key={arch.name}
                        type="button"
                        id={`arch-${arch.name.replace(/\s+/g, '-').toLowerCase()}`}
                        onClick={() => saveCompanionSelection(arch.name, arch.icon)}
                        className={`p-4 rounded-2xl border text-left flex gap-3 transition-all ${
                          companionName === arch.name
                            ? "bg-violet-900/5 border-sage-green/60 shadow-md"
                            : "bg-violet-950/5 border-violet-900/10 hover:border-violet-700/30"
                        }`}
                      >
                        <span className="text-2xl pt-1">{arch.icon}</span>
                        <div>
                          <span className="font-serif text-sm font-semibold text-dark-charcoal block">{arch.name}</span>
                          <span className="text-xs text-dark-charcoal/70 leading-relaxed font-sans">{arch.desc}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Default Interests Checklist */}
                <div>
                  <label className="block text-xs font-mono text-sage-green uppercase tracking-widest mb-2 font-bold">Your Stress-Relieving Interests</label>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_INTERESTS.map((interest) => {
                      const isSel = userProfile.interests.includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          id={`interest-check-${interest.toLowerCase().replace(/\s+/g, '')}`}
                          onClick={() => handleToggleInterest(interest)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                            isSel 
                              ? "bg-violet-900/10 border-sage-green text-sage-green" 
                              : "bg-violet-950/5 border-violet-900/15 text-dark-charcoal/60 hover:border-violet-700"
                          }`}
                        >
                          {interest}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Submit to alignment login */}
                <button
                  type="submit"
                  id="btn-signin-submit"
                  className="w-full py-3.5 bg-sage-green text-white text-sm font-bold rounded-xl transition hover:opacity-90 flex items-center justify-center gap-2 outline-none cursor-pointer shadow-sm"
                >
                  <Heart className="w-4 h-4 text-white fill-white/10" />
                  <span>Enter MindSpace Companion</span>
                </button>
              </form>
            </div>
          </motion.main>
        ) : (
          <motion.main 
            key="companion-dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 z-10 items-stretch"
          >
            
            {/* Left Column: Chat Panel (7 of 12 columns) */}
            <section className="lg:col-span-7 bg-warm-dark/50 border border-violet-900/10 rounded-3xl overflow-hidden shadow-xl flex flex-col justify-between min-h-[550px] wellness-glass">
              
              {/* Companion Chat Console Header */}
              <div className="border-b border-violet-900/10 bg-violet-950/5 p-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="text-xl animate-bounce">{companionAvatar}</span>
                  <div>
                    <span className="text-sm font-bold text-dark-charcoal font-serif">{companionName}</span>
                    <span className="text-[10px] text-sage-green block font-mono">Present Caring Partner</span>
                  </div>
                </div>

                {/* Custodial Note dossier Download button */}
                <button
                  id="btn-notes-dossier"
                  onClick={handleExportNotes}
                  disabled={messages.length <= 1}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-900/5 hover:bg-violet-900/10 text-dark-charcoal border border-violet-900/10 rounded-full text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="Wipe and backup all logged dialogue into a secure physical notes file"
                >
                  <FolderDown className="w-3.5 h-3.5 text-sage-green" />
                  <span>Sync & Download Notes</span>
                </button>
              </div>

              {/* Chat Dialogue Flow */}
              <div className="p-6 overflow-y-auto flex-1 max-h-[520px] h-[520px] space-y-6 flex flex-col justify-start">
                <AnimatePresence initial={false}>
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-[85%] flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                          
                          {/* Sender meta */}
                          <span className="text-[10px] text-dark-charcoal/40 font-mono mb-1.5 px-1">
                            {isUser ? userProfile.name : companionName} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>

                          {/* Bubble styling */}
                          <div
                            className={`p-4 rounded-2xl text-sm leading-relaxed ${
                              isUser
                                ? "bg-violet-900/10 border border-violet-900/20 text-dark-charcoal rounded-tr-none shadow-sm"
                                : "bg-violet-950/5 border border-violet-800/15 text-dark-charcoal rounded-tl-none shadow-sm"
                            }`}
                          >
                            <p className="whitespace-pre-line font-sans">{msg.text}</p>
                          </div>

                          {/* Instant metadata analysis tag */}
                          {!isUser && msg.analysis && (
                            <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                              <span className="px-2 py-0.5 bg-violet-900/10 border border-violet-850/15 rounded-full text-[9px] font-mono text-sage-green font-semibold">
                                Sensed: {msg.analysis.tone}
                              </span>
                              <span className="px-2 py-0.5 bg-amber-950/10 border border-amber-900/15 rounded-full text-[9px] font-mono text-honey-gold font-semibold">
                                Pattern: {msg.analysis.cognitivePattern}
                              </span>
                              <span className="px-2 py-0.5 bg-violet-900/5 border border-violet-900/10 rounded-full text-[9px] font-mono text-dark-charcoal/60">
                                Distress: {msg.analysis.distress}%
                              </span>
                            </div>
                          )}

                        </div>
                      </motion.div>
                    );
                  })}

                  {/* Thinking status indicator spinner */}
                  {isLoading && (
                    <motion.div
                       initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-start text-left"
                    >
                      <div className="flex flex-col items-start max-w-[85%]">
                        <span className="text-[10px] text-dark-charcoal/45 font-mono mb-1.5 px-1">
                          {companionName} • Standing by to listen
                        </span>
                        <div className="bg-violet-950/5 border border-violet-900/10 py-3.5 px-5 rounded-2xl rounded-tl-none flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-sage-green rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="w-1.5 h-1.5 bg-sage-green rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="w-1.5 h-1.5 bg-sage-green rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                          <span className="text-xs text-dark-charcoal/60 font-sans italic ml-1.5">Listening & reflecting...</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Transient API error recover prompt */}
                {apiError && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 bg-red-950/5 border border-red-900/10 rounded-2xl flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2 text-red-700">
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="text-xs font-semibold font-serif">Connection Issue</span>
                    </div>
                    <p className="text-xs text-dark-charcoal/70 font-sans leading-relaxed">{apiError}</p>
                    <button
                      onClick={() => {
                        setApiError(null);
                        handleSend();
                      }}
                      className="mt-1 border border-red-900/10 hover:bg-rose-50 text-red-600 font-semibold text-xs py-1.5 px-3 rounded-lg flex items-center gap-1.5 w-max transition-colors cursor-pointer outline-none"
                    >
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: "3s" }} />
                      <span>Retry Link</span>
                    </button>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Field container */}
              <form onSubmit={handleSend} className="border-t border-violet-900/10 p-4 bg-violet-950/5">
                <div className="relative flex items-center bg-violet-950/5 border border-violet-900/10 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-sage-green/20 focus-within:border-sage-green/60 transition-all duration-300">
                  <input
                    id="inp-chat-message"
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={`Share what's on your mind with your ${companionName}...`}
                    className="w-full pl-4 pr-12 py-3.5 text-sm bg-transparent outline-none text-dark-charcoal placeholder:text-dark-charcoal/30"
                    disabled={isLoading}
                  />
                  <button
                    id="btn-chat-send"
                    type="submit"
                    disabled={!inputText.trim() || isLoading}
                    className="absolute right-2.5 p-2 bg-sage-green hover:bg-opacity-90 disabled:bg-violet-950/5 disabled:text-dark-charcoal/35 text-white rounded-xl transition flex items-center justify-center outline-none cursor-pointer"
                  >
                    <Send className="w-4 h-4 ml-0.5" />
                  </button>
                </div>
                <div className="flex justify-between items-center mt-2 px-1 text-[10px] text-dark-charcoal/50 font-sans">
                  <span>🌿 Private, local-first memory logs</span>
                  <span>Press Enter to save</span>
                </div>
              </form>

            </section>

            {/* Right Column: Tabbed Calming Utilities & menstrual/interests planner (5 of 12 cols) */}
            <section className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Sub tabs nav selector */}
              <div className="flex overflow-x-auto bg-violet-950/50 border border-violet-900/40 p-1 rounded-2xl gap-1 shrink-0 scrollbar-none">
                
                <button
                  id="tab-insights"
                  onClick={() => setActiveTab("insights")}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    activeTab === "insights"
                      ? "bg-cyan-500 text-warm-bg shadow-sm font-bold"
                      : "text-dark-charcoal/70 hover:bg-violet-900/30 hover:text-dark-charcoal"
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Landscape</span>
                </button>

                <button
                  id="tab-period"
                  onClick={() => setActiveTab("period")}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    activeTab === "period"
                      ? "bg-cyan-500 text-warm-bg shadow-sm font-bold"
                      : "text-dark-charcoal/70 hover:bg-violet-900/30 hover:text-dark-charcoal"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Period Care</span>
                </button>

                <button
                  id="tab-relief"
                  onClick={() => setActiveTab("relief")}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    activeTab === "relief"
                      ? "bg-cyan-500 text-warm-bg shadow-sm font-bold"
                      : "text-dark-charcoal/70 hover:bg-violet-900/30 hover:text-dark-charcoal"
                  }`}
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>Relief Rituals</span>
                </button>

                <button
                  id="tab-breathing"
                  onClick={() => setActiveTab("breathing")}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    activeTab === "breathing"
                      ? "bg-cyan-500 text-warm-bg shadow-sm font-bold"
                      : "text-dark-charcoal/70 hover:bg-violet-900/30 hover:text-dark-charcoal"
                  }`}
                >
                  <Feather className="w-3.5 h-3.5" />
                  <span>Anchor</span>
                </button>

                <button
                  id="tab-safety"
                  onClick={() => setActiveTab("safety")}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    activeTab === "safety"
                      ? "bg-cyan-500 text-warm-bg shadow-sm font-bold"
                      : "text-dark-charcoal/70 hover:bg-violet-900/30 hover:text-dark-charcoal"
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Circle</span>
                </button>

                <button
                  id="tab-sheets"
                  onClick={() => setActiveTab("sheets")}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    activeTab === "sheets"
                      ? "bg-cyan-500 text-warm-bg shadow-sm font-bold"
                      : "text-dark-charcoal/70 hover:bg-violet-900/30 hover:text-dark-charcoal"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Google Sheets Sync</span>
                </button>

              </div>

              {/* Dynamic Sub Tab panel render */}
              <div className="flex-1">
                <AnimatePresence mode="wait">
                  
                  {/* landscape tab */}
                  {activeTab === "insights" && (
                    <motion.div
                      key="insights-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.15 }}
                    >
                      <EmotionalInsightsDashboard messages={messages} />
                    </motion.div>
                  )}

                  {/* period cycle companion widget */}
                  {activeTab === "period" && (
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
                            savePeriodSystem({ ...menstrualData, isActive: !menstrualData.isActive });
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                            menstrualData.isActive
                              ? "bg-red-500 text-warm-bg font-bold shadow-sm"
                              : "bg-violet-900 text-dark-charcoal/80 border border-violet-700/40"
                          }`}
                        >
                          {menstrualData.isActive ? "Sensing Active" : "Disabled"}
                        </button>
                      </div>

                      {menstrualData.isActive && (
                        <div className="space-y-4 animate-fadeIn">
                          
                          {/* Calendar Last Date Entry */}
                          <div className="p-3 bg-violet-950/20 border border-violet-900/40 rounded-xl space-y-2">
                            <label className="text-[11px] font-mono text-cyan-400 uppercase font-semibold">Start date of last period</label>
                            <input
                              type="date"
                              id="inp-period-last-date"
                              value={menstrualData.lastDate}
                              onChange={(e) => {
                                savePeriodSystem({ ...menstrualData, lastDate: e.target.value });
                              }}
                              className="w-full p-2 bg-violet-955 border border-violet-850 text-xs rounded-lg text-dark-charcoal outline-none placeholder:text-dark-charcoal/30 focus:border-cyan-400"
                            />
                          </div>

                          {/* Symptom selection checklist mapping */}
                          <div className="space-y-2">
                            <span className="text-[11px] font-mono text-cyan-400 uppercase font-semibold block">Symptoms logged today</span>
                            <div className="flex flex-wrap gap-2">
                              {["Cramps ⚡", "Fatigue 🔋", "Bloating 🎈", "Headache 💆‍♀️", "Mood Shifts 🌊", "Backache 🎒"].map(symptom => {
                                const checked = menstrualData.loggedSymptoms.includes(symptom);
                                return (
                                  <button
                                    key={symptom}
                                    id={`symptom-${symptom.toLowerCase().replace(/[^a-z]/g, '')}`}
                                    onClick={() => handleAddSymptom(symptom)}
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
                              {menstrualData.loggedSymptoms.length === 0 ? (
                                "Your companion is here. If you are feeling physical discomfort or cramps, log them above to show gentle, tailored relaxation tips."
                              ) : (
                                "Your symptoms are completely valid. Rest your body today and be gentle with yourself. We recommend " +
                                (menstrualData.loggedSymptoms.includes("Cramps ⚡") ? "applying local warmth, sipping warm herbal teas, " : "") +
                                (menstrualData.loggedSymptoms.includes("Fatigue 🔋") ? "allowing yourself complete guilt-free quiet time to unplug, " : "") +
                                (menstrualData.loggedSymptoms.includes("Mood Shifts 🌊") ? "and reminding yourself that physical fatigue always passes with rest. " : "") +
                                "Your MindSpace friend is here ready for a gentle chat."
                              )}
                            </p>
                          </div>
                        </div>
                      )}

                      {!menstrualData.isActive && (
                        <div className="p-6 rounded-2xl bg-violet-955/10 border border-violet-900/20 text-center text-xs text-dark-charcoal/45 italic leading-relaxed">
                          The period tracker is completely private and saved on your device, giving you a secure, compassionate space to log cycles. Toggle activation above to begin.
                        </div>
                      )}

                    </motion.div>
                   )}

                  {/* relief and interests suggests tab */}
                  {activeTab === "relief" && (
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
                        {getInterestSuggestions().map((rec, idx) => (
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
                  )}

                  {/* guided breathing widget */}
                  {activeTab === "breathing" && (
                     <motion.div
                      key="breathing-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                     >
                      <BreathingWidget />
                    </motion.div>
                  )}

                  {/* Google Sheets Sync Integration tab page */}
                  {activeTab === "sheets" && (
                    <motion.div
                      key="sheets-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="p-5 rounded-3xl wellness-glass border-violet-500/15 flex flex-col gap-5 text-dark-charcoal"
                    >
                      <div className="flex items-center gap-2 text-sage-green pb-1 border-b border-violet-900/10">
                        <FileSpreadsheet className="w-5 h-5 text-emerald-450" />
                        <h3 className="font-serif text-lg font-bold text-dark-charcoal">Google Sheets Cloud Sync</h3>
                      </div>

                      <p className="text-xs text-dark-charcoal/75 leading-relaxed font-sans">
                        Securely backup and mirror your <strong>MindSpace</strong> journaling balances, emotional charts analytics, and period wellness registers directly to a personal Google Sheet dashboard.
                      </p>

                      {/* Keys missing instructions guide */}
                      {sheetsKeysMissing ? (
                        <div className="p-4 bg-amber-500/10 border border-amber-900/20 rounded-2xl flex flex-col gap-3 text-xs text-dark-charcoal">
                          <div className="flex gap-2 items-start text-amber-500">
                            <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-amber-500" />
                            <div>
                              <span className="font-bold text-amber-600">Google Sheets API Configuration Required</span>
                              <p className="text-dark-charcoal/80 mt-1 font-normal leading-normal text-[11px]">
                                The workspace currently has no custom Google Client ID defined. Follow these instructions to set up your integration:
                              </p>
                            </div>
                          </div>
                          <ol className="list-decimal pl-5 space-y-1.5 text-dark-charcoal/75 font-sans">
                            <li>Create an OAuth Web Client credential on your <a href="https://console.cloud.google.com/apis/credentials" target="_blank" className="text-cyan-500 underline font-semibold">Google Cloud Console</a>.</li>
                            <li>Set your Authorized Redirect URI to:<br/>
                              <code className="block bg-violet-950/25 p-2 rounded-lg font-mono text-[10px] select-all word-break-all mt-1 lg:max-w-xs xl:max-w-md">
                                {window.location.origin}/auth/callback
                              </code>
                            </li>
                            <li>Click on the <strong>Settings</strong> configuration panel in your <strong>AI Studio Build IDE</strong> (or user secrets panel) and configure:
                              <ul className="list-disc pl-4 mt-1 font-semibold space-y-0.5 text-[11px]">
                                <li><code>GOOGLE_CLIENT_ID</code></li>
                                <li><code>GOOGLE_CLIENT_SECRET</code></li>
                              </ul>
                            </li>
                          </ol>
                          <p className="text-[10px] text-dark-charcoal/50 leading-tight italic font-sans">
                            * This setup allows Google credentials validation in local testing contexts. Once saved, refresh this applet!
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Authentication status panels */}
                           {!sheetsToken ? (
                            <div className="p-5 rounded-2xl bg-violet-950/20 border border-violet-900/15 text-center flex flex-col items-center gap-4">
                              <div className="w-12 h-12 rounded-full bg-violet-900/15 border border-violet-900/10 flex items-center justify-center text-xl shadow-inner">
                                🔒
                              </div>
                              <div>
                                <span className="text-sm font-semibold font-serif block text-dark-charcoal font-bold">Link Google Account</span>
                                <p className="text-[11px] text-dark-charcoal/60 mt-1 max-w-xs font-sans">
                                  Connect to authorize MindSpace to read/write spreadsheets on your behalf.
                                </p>
                              </div>
                              <button
                                onClick={handleConnectGSheets}
                                className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-300 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                              >
                                <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24">
                                  <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.48 15 .8 12 .8 7.35.8 3.4 3.47 1.45 7.42l3.86 3C6.27 7.42 8.92 5.04 12 5.04z" />
                                  <path fill="#4285F4" d="M23.49 12.27c0-.82-.07-1.61-.21-2.38H12v4.51h6.46c-.28 1.46-1.1 2.69-2.34 3.52v2.93h3.78c2.21-2.03 3.49-5.03 3.49-8.58z" />
                                  <path fill="#FBBC05" d="M5.31 14.58a7.17 7.17 0 0 1-.37-2.3c0-.8.13-1.58.37-2.3V6.98H1.45a11.96 11.96 0 0 0 0 10.04l3.86-2.44z" />
                                  <path fill="#34A853" d="M12 23.2c3.24 0 5.97-1.07 7.96-2.93l-3.78-2.93c-1.05.7-2.4 1.12-4.18 1.12-3.08 0-5.73-2.38-6.69-5.38l-3.86 3a11.97 11.97 0 0 0 10.55 7.12z" />
                                </svg>
                                <span>Sign in with Google</span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-900/10 flex items-center justify-between gap-3 text-xs">
                                <div className="flex gap-2 items-center text-emerald-800">
                                  <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                                  <div>
                                    <span className="font-bold block text-dark-charcoal">Connected to Google Sheets</span>
                                    <span className="text-[10px] text-dark-charcoal/65 mt-0.5">Cloud Sync is authorized & active</span>
                                  </div>
                                </div>
                                <button
                                  onClick={handleDisconnectGSheets}
                                  className="px-2.5 py-1 text-[10px] font-semibold bg-violet-950/10 hover:bg-red-500/10 hover:text-red-500 text-dark-charcoal border border-violet-900/10 rounded-lg transition shrink-0 cursor-pointer"
                                >
                                  Disconnect
                                </button>
                              </div>

                              {/* Spreadsheet link configuration container */}
                              <div className="p-4 rounded-xl bg-violet-950/25 border border-violet-900/10 space-y-3">
                                <div>
                                  <label className="block text-[10px] font-mono text-sage-green uppercase tracking-wider mb-1 font-bold">
                                    Spreadsheet Link
                                  </label>
                                  <p className="text-[11px] text-dark-charcoal/70 leading-normal">
                                    If you have an existing MindSpace Sheet, paste its ID below. Otherwise, we will automatically create one for you upon synchronizing!
                                  </p>
                                </div>

                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={sheetsSpreadsheetId}
                                    onChange={(e) => {
                                      setSheetsSpreadsheetId(e.target.value);
                                      localStorage.setItem("mindspace_sheets_spreadsheet_id", e.target.value);
                                    }}
                                    placeholder="Automatic Creation (or paste Google Sheet ID)"
                                    className="flex-1 p-2 bg-violet-950/5 border border-violet-900/10 rounded-xl text-xs text-dark-charcoal placeholder-dark-charcoal/30 outline-none focus:border-cyan-500/40"
                                  />
                                </div>

                                {sheetsSpreadsheetId && (
                                  <a
                                    href={`https://docs.google.com/spreadsheets/d/${sheetsSpreadsheetId}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-1.5 w-full py-2 bg-cyan-950/30 hover:bg-cyan-950/40 border border-cyan-800/20 text-cyan-500 rounded-xl text-[11px] font-bold transition hover:scale-[1.01] text-center"
                                  >
                                    <Link className="w-3.5 h-3.5" />
                                    <span>Open Google Sheet Dashboard ↗</span>
                                  </a>
                                )}
                              </div>

                              {/* Sync commands */}
                              <div className="space-y-2 pt-1">
                                <button
                                  onClick={handleSyncGSheets}
                                  disabled={isSyncingGSheets || messages.length === 0}
                                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] shadow-md shadow-cyan-900/10"
                                >
                                  <RefreshCw className={`w-4 h-4 ${isSyncingGSheets ? "animate-spin" : ""}`} />
                                  <span>{isSyncingGSheets ? "Uploading Data..." : "Synchronize Now"}</span>
                                </button>

                                {gSheetsLastSynced && (
                                  <div className="text-center text-[10px] text-dark-charcoal/50 font-mono mt-1">
                                    Last Sync Completion: {gSheetsLastSynced}
                                  </div>
                                )}

                                {gSheetsSyncSuccess && (
                                  <div className="p-2 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 rounded-xl text-[11px] text-center font-semibold animate-fadeIn">
                                    ✔ Logs mirrored to Google Sheets perfectly!
                                  </div>
                                )}

                                {gSheetsSyncError && (
                                  <div className="p-3 bg-red-500/10 text-red-600 border border-red-900/10 rounded-xl text-[11px] text-left leading-relaxed font-sans">
                                    <span className="font-bold block mb-0.5">❌ Sync Failed</span>
                                    {gSheetsSyncError}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* safeties & helplines */}
                  {activeTab === "safety" && (
                    <motion.div
                      key="safety-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <SafetyProtocols />
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>

               {/* General Disclaimer */}
              <div className="p-4 bg-violet-950/10 border border-violet-900/25 rounded-2xl text-[10px] text-dark-charcoal/40 leading-relaxed font-sans italic">
                MindSpace is a non-clinical, supportive wellness companion. This application is designed for reflection, self-compassion, and quiet comfort. It does not replace professional medical or psychiatric care; please obtain professional advice if you are in high distress.
              </div>

            </section>

          </motion.main>
        )}
      </AnimatePresence>

      {/* Persistent Grounded Footer */}
      <footer className="border-t border-violet-900/40 bg-warm-bg/40 py-4 px-6 text-center text-[11px] text-dark-charcoal/40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-1.5 font-sans">
          <span>MindSpace Care • Fully Private & Persistent Locally</span>
          <span className="font-mono text-cyan-400">"Be gentle with your mind today."</span>
        </div>
      </footer>

    </div>
  );
}
