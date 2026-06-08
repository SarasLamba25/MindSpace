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
}

export interface MenstrualCycle {
  isActive: boolean;
  lastDate?: string; // YYYY-MM-DD
  cycleLength: number; // default 28
  periodDuration: number; // default 5
  loggedSymptoms: string[]; // cramping, mood swings, fatigue, etc.
}
