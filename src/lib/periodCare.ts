import type { Phase } from "../shared/phases";

export interface CareTip {
  tag: string;
  title: string;
  desc: string;
}

interface Inputs {
  phase: Phase | null;
  daysUntil: number | null; // days until the predicted next period (negative = late)
  symptoms: string[]; // logged for the selected day, e.g. "Cramps ⚡"
  pain?: number;
  interests: string[];
  distress?: number; // latest AI-scored distress from chat, 0-100
}

const SYMPTOM_TIPS: Record<string, CareTip> = {
  Cramps: { tag: "For cramps", title: "Warmth first", desc: "Hold a warm water bottle on your lower belly for 15 to 20 minutes and sip something warm. Gentle stretching can ease the tightness too." },
  Fatigue: { tag: "For tiredness", title: "Protect your energy", desc: "Cut your to-do list to the 2 or 3 things that truly matter today. A 20-minute rest counts as productive." },
  Bloating: { tag: "For bloating", title: "Light and slow", desc: "Eat smaller, lighter meals, drink water, and take a slow 10-minute walk. Ginger tea helps many people." },
  Headache: { tag: "For headaches", title: "Water, dim lights, quiet", desc: "Drink a glass of water, rest your eyes away from screens, and try a cool cloth on your forehead." },
  Mood: { tag: "For mood shifts", title: "Name it, don't fight it", desc: "Mood swings around your cycle are real and they pass. Write down three feelings and one small thing that would help, or chat with your companion." },
  Backache: { tag: "For backache", title: "Heat and a gentle stretch", desc: "A warm compress on your lower back plus a few minutes of child's pose or knees-to-chest can loosen it up." },
};

const PHASE_TIPS: Record<Phase, CareTip> = {
  menstrual: { tag: "Period days", title: "Go gently, eat well", desc: "Warm, comforting food with some iron (dal, greens, chana) helps. Plan lighter days if you can, and get enough sleep." },
  follicular: { tag: "Rising energy", title: "Good time to start things", desc: "Energy often climbs now. It's a nice window for new habits, harder study sessions or exercise." },
  midcycle: { tag: "Peak energy", title: "Use the spark", desc: "Many people feel most social and focused around now. Good for presentations, group work or catching up with friends." },
  luteal: { tag: "Slowing down", title: "Build a steady routine", desc: "Keep meals regular, move a little each day and protect your sleep. This sets up an easier few days ahead." },
  premenstrual: { tag: "Pre-period days", title: "Be kinder to yourself", desc: "Tiredness, low mood and irritability are common now. Go lighter on caffeine and sugar, sleep early, and avoid scheduling too much." },
};

const INTEREST_TIPS: Record<string, CareTip> = {
  Yoga: { tag: "Your interest: Yoga", title: "Gentle cycle-friendly stretches", desc: "Try child's pose, cat-cow and a supine twist for 5 minutes. Skip anything intense if you have pain." },
  Music: { tag: "Your interest: Music", title: "Make a comfort playlist", desc: "Put on slow, familiar songs and let your shoulders drop. Music is a great pairing with a warm drink." },
  Art: { tag: "Your interest: Art", title: "Doodle it out", desc: "Ten minutes of colouring or sketching gives your mind a break from discomfort." },
  Reading: { tag: "Your interest: Reading", title: "A cosy reading hour", desc: "Curl up with something light and comforting. Rest with a purpose." },
  "Nature Walk": { tag: "Your interest: Nature walk", title: "A slow walk outside", desc: "A short, easy walk in fresh air can lift mood and ease cramps and bloating. Keep the pace gentle." },
  Gardening: { tag: "Your interest: Gardening", title: "Tend your plants", desc: "Light, calming tasks like watering and misting plants are a soft way to reset." },
  Gaming: { tag: "Your interest: Gaming", title: "A low-stress game", desc: "Pick something relaxing and cosy rather than competitive, ideally with a heating pad nearby." },
};

export function getCareTips({ phase, daysUntil, symptoms, pain, interests, distress }: Inputs): CareTip[] {
  const tips: CareTip[] = [];
  const add = (t?: CareTip) => {
    if (t && !tips.some((x) => x.title === t.title)) tips.push(t);
  };

  if ((pain ?? 0) >= 7) {
    add({ tag: "Please note", title: "Strong pain deserves attention", desc: "Pain this strong isn't something to push through. If it stops you from daily life, or it's new for you, please talk to a doctor or a trusted adult." });
  }

  if (daysUntil !== null && daysUntil >= 0 && daysUntil <= 3) {
    add({ tag: "Heads-up", title: daysUntil === 0 ? "Your period may start today" : `Your period may start in ${daysUntil} day${daysUntil === 1 ? "" : "s"}`, desc: "Keep pads or other supplies in your bag, wear something comfortable, and plan a lighter schedule." });
  }

  for (const s of symptoms) {
    const key = Object.keys(SYMPTOM_TIPS).find((k) => s.startsWith(k));
    if (key) add(SYMPTOM_TIPS[key]);
  }

  if ((distress ?? 0) >= 70 && (phase === "premenstrual" || phase === "menstrual")) {
    add({ tag: "Your recent check-in", title: "This might be partly your cycle", desc: "Stress can feel bigger around your period. It's still real, so try the Anchor tab for a breathing exercise and talk to your companion or someone you trust." });
  }

  if (phase) add(PHASE_TIPS[phase]);

  for (const i of interests) {
    if (tips.length >= 5) break;
    add(INTEREST_TIPS[i]);
  }

  return tips.slice(0, 5);
}
