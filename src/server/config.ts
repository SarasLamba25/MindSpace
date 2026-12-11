import dotenv from "dotenv";

dotenv.config();

const PLACEHOLDERS = new Set([
  "",
  "MY_GEMINI_API_KEY",
  "MY_GOOGLE_CLIENT_ID",
  "MY_GOOGLE_CLIENT_SECRET",
  "MY_APP_URL",
  "YOUR_GEMINI_API_KEY",
  "YOUR_GOOGLE_CLIENT_ID",
  "YOUR_GOOGLE_CLIENT_SECRET",
]);

export function isConfigured(value: string | undefined): value is string {
  return !!value && !PLACEHOLDERS.has(value.trim());
}

export const config = {
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT) || 3000,
  geminiKey: process.env.GEMINI_API_KEY,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  appUrl: process.env.APP_URL,
  // Tried in order; the next one is used when a model keeps failing.
  models: (process.env.GEMINI_MODELS ?? "gemini-3.5-flash,gemini-flash-latest,gemini-3.1-flash-lite")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean),
};
