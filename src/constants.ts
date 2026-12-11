export const COMPANION_ARCHETYPES = [
  { name: "Supportive Partner", desc: "A down-to-earth assistant who validates your feelings and stands right beside you.", icon: "☕", greeting: "Hey there. I'm so glad you decided to sit down and share with me today. I'm right here to listen, validate, and help you sort through any stress or challenges you might be carrying. How has your day really been going?" },
  { name: "Compassionate Mentor", desc: "A calm, gentle mentor focused on thoughtful guidance and clear reflections.", icon: "🍵", greeting: "Welcome in. Please take a comfortable pause. I am right here with you to listen carefully, share some warm, practical perspectives, and hold safe space. What has been on your mind lately?" },
  { name: "Caring Listener", desc: "A completely non-judgmental, warm presence who is always cheering in your corner.", icon: "🌿", greeting: "Hi! This is your quiet space to unpack whatever is weighing you down, or just talk about your day. I am happy to listen and keep you company. How are you feeling right now?" },
];

export const COMPANION_AVATARS = ["☕", "🍵", "🌿", "🦊", "🌸", "🎨"];
export const AVAILABLE_INTERESTS = ["Music", "Reading", "Nature Walk", "Gardening", "Art", "Gaming", "Yoga"];
export const PERIOD_SYMPTOMS = ["Cramps ⚡", "Fatigue 🔋", "Bloating 🎈", "Headache 💆‍♀️", "Mood Shifts 🌊", "Backache 🎒"];

export type TabId = "insights" | "period" | "relief" | "breathing" | "safety" | "sheets";

// Same keys as before, so existing users keep their data.
export const STORAGE_KEYS = {
  profile: "mindspace_profile_v2",
  companionName: "mindspace_companion_name_v2",
  companionAvatar: "mindspace_companion_avatar_v2",
  period: "mindspace_period_v2",
  chats: "mindspace_chats_v2",
  sheetsToken: "mindspace_sheets_token",
  sheetsRefresh: "mindspace_sheets_refresh_token",
  sheetsExpiresAt: "mindspace_sheets_expires_at",
  sheetsId: "mindspace_sheets_spreadsheet_id",
  sheetsLastSynced: "mindspace_sheets_last_synced",
} as const;
