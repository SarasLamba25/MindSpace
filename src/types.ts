export interface EmotionalAnalysis {
  tone: string;
  distress: number; // 0-100
  openness: number; // 0-100
  theme: string;
  insight: string;
  happinessPoints: number; // 0-100 based on joy/gratitude/resilience
  motivation: string; // Ethereal motivational quote/whisper
  cognitivePattern: string; // eg. 'Catastrophizing', 'Overthinking', 'Mind-Reading', 'Grounded Focus', 'Self-Compassion'
  interestsClue: string; // eg. 'Music', 'Nature', 'Reading', 'Art', 'None detected'
}

export interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string; // ISO String
  analysis?: EmotionalAnalysis;
}

export interface Session {
  id: string;
  title: string;
  createdAt: string;
  messages: Message[];
}

export interface UserProfile {
  name: string;
  avatar: string; // emoji or designator
  signedIn: boolean;
  interests: string[]; // default interests
  periodCareEnabled?: boolean; // optional feature; when unset, follows older saved data
}

export type Flow = "none" | "spotting" | "light" | "medium" | "heavy";

export interface CycleEntry {
  start: string; // YYYY-MM-DD, first day of a period
  end?: string; // YYYY-MM-DD, last day of that period
}

export interface DayLog {
  flow?: Flow;
  pain?: number; // 0-10
  mood?: number; // 1-5
  energy?: number; // 1-5
  symptoms: string[];
  note?: string;
}

export interface MenstrualCycle {
  isActive: boolean;
  cycleLength: number; // fallback until enough history exists
  periodDuration: number; // fallback until enough history exists
  cycles: CycleEntry[]; // history of periods, the basis for personal predictions
  logs: Record<string, DayLog>; // keyed by YYYY-MM-DD
  shareWithCompanion: boolean; // opt-in: tell the AI companion the cycle phase (never dates)
}
