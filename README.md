# 🍃 MindSpace - Personal Wellness Balance & Soul Companion

MindSpace is a highly polished, full-stack personal wellness companion and mental hygiene assistant designed to lower cortisol feedback loops, restore emotional homeostasis, and organize personal cycles seamlessly. 

The application is built on top of a highly responsive, modern React dashboard backed by a secure Node.js (Express) server that features deep, server-authenticated integrations to both the **Gemini API** (for conversational soul-guidance analysis and emotional tone mapping) and **Google Sheets OAuth** (for secure, real-time client-to-cloud workspace mirrors).

---

## ✨ Features

### 1. ⚓ Mindfulness Anchor Hub
A multi-modal micro-meditation chamber designed to soothe nervous system responses in real time:
- **Box Breathing (4-4-4-4)**: Resonant breathing loop to build focal control and carbon dioxide tolerance.
- **Relaxing Breath (4-7-8)**: Inspired by Dr. Andrew Weil's traditional pranayama technique to down-regulate acute fight-or-flight stress.
- **5-4-3-2-1 Sensory Grounding Rule**: A step-by-step interactive guidance chamber anchoring users into immediate real-world coordinates across 5 sights, 4 physical tactile feelings, 3 auditory elements, 2 scents, and 1 taste.

### 2. 🦮 AI Companion & Reflection Guide
- Selectable compassionate human and animal archetypes (e.g., *Caring Partner*, *Zen Master*, *Supportive Fox*).
- Dynamic conversational inputs paired with emotional tone analytics tracking Distress Levels, Openness Percentage, Happiness points, and identified wellness themes.

### 3. 📊 Daily Emotional Insights Analytics & Distress Outlook
- A **distress outlook** card projects the next few check-ins from the AI-scored distress trend (smoothed level + damped slope) and flags a risk level. It is an explainable heuristic for reflection, not a clinical prediction.
- Crisis language is detected on the server independently of the AI model; helplines are always shown, even if the AI service is down.
- Interactive canvas charts mapping cognitive climates and emotional timeline progress.
- Clean vector dashboards tracking user growth markers powered by `recharts`.

### 4. 🩸 Personal Period Care (optional)
- Off by default. Choose it at sign-in or add it later with the "+ Period Care" button; you can hide it any time and your saved data stays on the device.
- Learns **your own** cycle length, period length and regularity from the periods you log (falls back to a 28-day estimate until it has data), and predicts the next period as a date range with a countdown.
- Shows today's phase (period days, fresh-start, mid-cycle, slow-down, pre-period) on a calendar and phase bar.
- Daily log: flow, pain, mood, energy, symptoms and a private note.
- Personal insights from your own logs: when each symptom usually shows up, and whether chat-check-in stress rises in a particular phase.
- Care tips tailored to today's symptoms, phase, interests and recent stress. Gentle "worth mentioning to a doctor" notes for patterns like very short or long cycles or repeated severe pain. These are prompts, not diagnoses.
- Private by default: data stays on the device. An opt-in switch lets the AI companion know only the phase name, never dates or logs. Delete-all button included. Google Sheets sync writes the cycle summary and daily log when you choose to sync.

### 5. 🗃️ Google Sheets Cloud Sync
- Real-time OAuth authentication proxy yielding zero public data vulnerability.
- Automated creation and incremental updating of dual-worksheet logs:
  - `"Reflection Logs"`: Mapping chat history, cognitive analytics, and thematic companion insights.
  - `"Period Care Logs"`: Syncing cycle length, status, and wellness symptom anchors.

---

## 🛠️ Stack & Technologies

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS, Framer Motion (`motion/react`) for fluid component transitions.
- **Backend Service**: Node.js, Express, dynamic proxy redirects with secure environment mapping.
- **API integrations**: Google Cloud OAuth 2.0 Client credentials flow, Google Sheets API v4, Google Gemini API Developer SDK.

---

## 🚀 Setting Up the Repository Locally

### 1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/mindspace-wellness.git
cd mindspace-wellness
```

### 2. Install dependencies:
```bash
npm install
```

### 3. Configure the Environment:
Create a `.env` file in the root directory (using the variables declared in `.env.example` as a checklist blueprint):

```env
# Google Gemini API key used for conversational reflection helpers
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

# Google Cloud OAuth client credentials (for Google Sheets sync)
GOOGLE_CLIENT_ID="YOUR_GOOGLE_CLIENT_ID"
GOOGLE_CLIENT_SECRET="YOUR_GOOGLE_CLIENT_SECRET"

# Development deployment runtime URL
APP_URL="http://localhost:3000"
```

> 💡 *Note: To generate `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, create a Web Client OAuth Credential inside the [Google Cloud Console Credentials Panel](https://console.cloud.google.com/apis/credentials). Ensure that your `Authorized Redirect URIs` list includes `http://localhost:3000/auth/callback`.*

### 4. Run the Development Server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view your local companion interface!

### 5. Compile for Production:
```bash
# Builds the production assets and bundles the Express server using esbuild
npm run build

# Start the compiled production program
npm run start
```

---

## 🧱 Project Structure
```
server.ts                  Express entry (createApp + Vite/static serving)
src/server/                config, Gemini client (structured JSON output), safety, rate limit, routes/
src/shared/helplines.ts    Helpline numbers shared by server and UI
src/hooks/                 usePersistentState, useChat, useGoogleSheets
src/lib/                   prediction (distress outlook), relief, export, storage, sheets
src/components/            Header, SignInView, ChatPanel, TabBar, panels, dashboards
tests/                     npm test (node:test via tsx)
```

## 🧪 Tests
```bash
npm test        # unit tests for the forecast, safety detection, parsing and API routes
npm run lint    # type-check
```

## 🔒 Security Design
The application establishes strict server-side boundary proxies. Secret API keys (`GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY`) **never** reach browsers or client log outputs. Web authentication parameters utilize dynamically negotiated target callback URIs matching the hosting runtime context, mitigating cross-site scripting vulnerabilities.

- OAuth uses a one-time `state` value; the popup posts tokens only to this app's own origin, and the receiving page ignores messages from any other origin.
- All text shown on the OAuth popup pages is HTML-escaped. `/api/chat` validates and size-limits input and is rate limited per IP.
- Set `APP_URL` in production so the OAuth redirect URI is stable behind proxies.
