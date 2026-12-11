export interface Suggestion {
  type: string;
  title: string;
  desc: string;
}

export function getReliefSuggestions(interests: string[], tone: string, distress: number): Suggestion[] {
  const t = tone.toLowerCase();
  const out: Suggestion[] = [];

  for (const interest of interests) {
    switch (interest) {
      case "Music":
        out.push(
          t === "anxious" || distress > 60
            ? { type: "Music 🎵", title: "Soothing Acoustic Chords", desc: "Listen to cozy acoustic guitar loops or gentle light woodwind sounds. Close your eyes and let your breathing slow down naturally." }
            : { type: "Music 🎵", title: "Warm Acoustic Lofi Journey", desc: "Put on some warm, simple acoustic lofi beats to keep your flow bright, light, and comfortable." }
        );
        break;
      case "Reading":
        out.push(
          t === "sad"
            ? { type: "Reading 📖", title: "Cozy Contemporary Stories", desc: "Read a short, comforting memoir or piece of realistic fiction. It helps shift focus and gives clean emotional comfort." }
            : { type: "Reading 📖", title: "Light Historical Essays", desc: "Explore a relaxing chapter of historical journals or nature writing. Step away from immediate thoughts with a fresh topic." }
        );
        break;
      case "Nature Walk":
        out.push({ type: "Nature Walk 🌲", title: "Fresh Air Reset", desc: "Step outside for a few minutes. Focus on the fresh air, the solid feel of the ground, and let your body reset." });
        break;
      case "Gardening":
        out.push({ type: "Gardening 🌱", title: "Tactile Plant Care", desc: "Water your plants, mist their leaves, or prune dry twigs. Grounding your hands in living soil is deeply centering." });
        break;
      case "Art":
        out.push(
          t === "angry" || distress > 70
            ? { type: "Art 🎨", title: "Pencil Scribble & Discard", desc: "Grab a sheet of paper and scribble your heaviest frustrations with a charcoal or dark pencil, then crumple and recycle it as a release." }
            : { type: "Art 🎨", title: "Mandala Drawing", desc: "Draw simple concentric circles or soft, repeating organic patterns. Lose your focus in rhythmic pencil work." }
        );
        break;
      case "Gaming":
        out.push({ type: "Gaming 🎮", title: "Peaceful Simulator Session", desc: "Open a relaxing simulator (sky, farming, or gentle town-builder games). Engage in simple, warm loops of crafting." });
        break;
      case "Yoga":
        out.push({ type: "Yoga 🧘‍♀️", title: "Warm Shoulder & Neck Stretch", desc: "Do 3 simple neck rolls and shoulder movements. Let go of physical tension accumulated in your body." });
        break;
    }
  }

  if (out.length === 0) {
    out.push({ type: "MindSpace Guide ☕", title: "Pick a few interests", desc: "You haven't chosen any interests yet. Add music, art, or gardening to your profile to get relief rituals that fit you." });
  }
  return out;
}
