import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const isProd = process.env.NODE_ENV === "production";
const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  // Lazy constructor for Google Gen AI
  let aiClient: GoogleGenAI | null = null;
  function getAiClient(): GoogleGenAI {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        throw new Error("GEMINI_API_KEY is not configured or is using the placeholder.");
      }
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return aiClient;
  }

  // Generates content using a fallback queue of models and exponential backoff on transient errors (like 503)
  async function generateContentWithRetry(
    client: GoogleGenAI,
    systemInstruction: string,
    contents: any
  ): Promise<{ text: string; modelUsed: string }> {
    const models = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
    let lastError = null;

    for (const model of models) {
      let retries = 3;
      let delay = 600; // ms
      while (retries > 0) {
        try {
          const response = await client.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction,
              temperature: 0.7,
            },
          });
          if (response && response.text) {
            return { text: response.text, modelUsed: model };
          }
          throw new Error("No response text received from Gemini API.");
        } catch (err: any) {
          lastError = err;
          const status = err.status || (err.error && err.error.code);
          console.warn(
            `Model failure notification - [Model: ${model}] [Retries remaining: ${retries - 1}] [Status/Code: ${status}]:`,
            err.message || err
          );

          // If it's a client authentication/bad-argument error, retry-loop will not help; fallback to next model
          if (status === 400 || status === 401 || status === 403) {
            break;
          }

          retries--;
          if (retries > 0) {
            await new Promise((resolve) => setTimeout(resolve, delay));
            delay *= 2; // exponential backoff
          }
        }
      }
    }
    throw lastError || new Error("Failed to generate response across multiple models and retries.");
  }

  // API endpoint for MindSpace AI Chat companion
  app.post("/api/chat", async (req, res) => {
    try {
      const { chatHistory } = req.body;

      if (!chatHistory || !Array.isArray(chatHistory)) {
        return res.status(400).json({ error: "chatHistory must be an array of messages." });
      }

      const client = getAiClient();

      const systemInstruction = `You are MindSpace, a warm, wise, and deeply compassionate human companion. You are a grounded, empathetic, and friendly space to share thoughts—acting like a supportive counselor or an incredibly clear-headed, kind friend.

YOUR PERSONALITY AND VOICE:
- Extremely warm, down-to-earth, genuine, and human. Strictly avoid all cosmic, celestial, stardust, mystical, ancient, or supernatural concepts.
- Talk like a real, supportive human being. Be empathetic, practical, and gentle.
- Always validate the user's emotion and situation deeply and naturally.
- Never write like a generic, repetitive AI assistant (e.g., do not say "As an AI..." or "Here is what you can do" or give bulleted checklists of sterile advice. Do not over-use "I'm sorry to hear that" or generic phrases).
- Give them a "Happiness Score" (0 to 100) based on their positive outlook, self-compassion, resilience, or active effort to calm.
- Keep the conversational response under 80 words. Be short, warm, and highly conversational.
- Actively listen: Reflect back their situation with genuine care and human-focused words.
- If distress feels high (above 80), gently ask if they have someone close in their life (friends, family, partners) they can confide in.

CRITICAL FORMATTING INSTRUCTION:
Your response MUST consist of two distinct parts:
1. Your warm, natural conversational response (under 80 words).
2. On a new, separate line, append exactly the string:
"ANALYSIS:" followed by a compact JSON object (WITHOUT any markdown formatting or backticks) analyzing the user's emotional state in this exact schema:
{"tone":"<one word like anxious/sad/hopeful/angry/calm>","distress":<0-100 number>,"openness":<0-100 number>,"theme":"<2-3 word topic like work stress, loneliness, family conflict>","insight":"<one practical sentence observation about their emotional state>","happinessPoints":<0-100 score>,"motivation":"<one down-to-earth, supportive reminder or comfort quote related to their situation>","cognitivePattern":"<one phrase like Overthinking, Catastrophizing, Mind-Reading, Self-Blame, Grounded Reflection, Self-Compassion>","interestsClue":"<one word interest deduced or 'None detected'>"}

Your complete output must look exactly like this:
"I hear how overwhelming that project feels right now. It is completely natural to feel stretched thin when deadlines pile up like this. Please remember you don't have to carry the whole load on your own. Is there a teammate or friend you could talk to today to catch your breath?
ANALYSIS:{"tone":"anxious","distress":62,"openness":80,"theme":"work pressure","insight":"High self-imposed standards are causing overwhelm and isolation.","happinessPoints":45,"motivation":"You are doing the best you can, and your best is absolutely enough.","cognitivePattern":"Overthinking","interestsClue":"Art"}"

SAFETY PROTOCOL:
- If the user expresses self-harm or suicidal thoughts, respond with unconditional care and sympathy, then provide professional helplines immediately:
  - iCall (India): 9152987821
  - Vandrevala Foundation: 1860-2662-345
- Always end crisis responses with: "Please know that you are not alone, and help is available."
- Distress must be set high (90-100) and the insight must note crisis status.
`;

      const contents = chatHistory.map((msg: any) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.text }],
      }));

      // Call our robust retry/fallback generator helper
      const { text: rawText, modelUsed } = await generateContentWithRetry(client, systemInstruction, contents);

      console.log(`[MindSpace] Call completed using model: ${modelUsed}`);

      // Parse conversational text and analysis
      let mainText = rawText;
      let analysisObj = {
        tone: "calm",
        distress: 30,
        openness: 70,
        theme: "general check-in",
        insight: "MindSpace is listening attentively to your thoughts.",
        happinessPoints: 50,
        motivation: "Pause and breathe; you are exactly where you are meant to be.",
        cognitivePattern: "Grounded Reflection",
        interestsClue: "None detected",
      };

      const analysisIndex = rawText.indexOf("ANALYSIS:");
      if (analysisIndex !== -1) {
        mainText = rawText.substring(0, analysisIndex).trim();
        const jsonString = rawText.substring(analysisIndex + "ANALYSIS:".length).trim();
        try {
          const cleanedJson = jsonString.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
          const parsed = JSON.parse(cleanedJson);
          if (parsed && typeof parsed === "object") {
            analysisObj = {
              tone: parsed.tone || "calm",
              distress: typeof parsed.distress === "number" ? parsed.distress : 30,
              openness: typeof parsed.openness === "number" ? parsed.openness : 70,
              theme: parsed.theme || "general check-in",
              insight: parsed.insight || "Taking dynamic, thoughtful notes on our reflection.",
              happinessPoints: typeof parsed.happinessPoints === "number" ? parsed.happinessPoints : 50,
              motivation: parsed.motivation || "Take things one step at a time; you are doing your best.",
              cognitivePattern: parsed.cognitivePattern || "Grounded Reflection",
              interestsClue: parsed.interestsClue || "None detected",
            };
          }
        } catch (err) {
          console.error("Failed to parse analysis metadata JSON from model output:", err, jsonString);
        }
      }

      res.json({
        text: mainText,
        analysis: analysisObj,
      });
    } catch (error: any) {
      console.error("Critical error in /api/chat:", error);
      res.status(500).json({
        error: error.message || "An error occurred while talking to MindSpace.",
      });
    }
  });

  // API endpoints for Google Sheets OAuth Authentication Link
  app.get("/api/auth/google/url", (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId || clientId === "MY_GOOGLE_CLIENT_ID") {
      return res.json({ missingKeys: true });
    }

    // Determine the redirect URI dynamically based on the request host
    const host = req.get("host") || "localhost:3000";
    const isSsl = host.includes(".run.app") || req.secure;
    const redirectUri = `${isSsl ? "https" : "http"}://${host}/auth/callback`;

    const scope = "https://www.googleapis.com/auth/spreadsheets";

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: scope,
      access_type: "offline",
      prompt: "consent",
    });

    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    res.json({ url: googleAuthUrl });
  });

  // Google OAuth redirect callback endpoint. Exchanges the auth code for access & refresh tokens
  app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
    const { code, error } = req.query;

    if (error) {
      return res.send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding-top: 50px; background-color: #fcfbfa; color: #7f1d1d;">
            <div style="max-width: 450px; margin: 0 auto; padding: 24px; border: 1px solid #fee2e2; border-radius: 16px; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
              <h3 style="margin-bottom: 8px;">❌ Authentication Cancelled</h3>
              <p style="font-size: 14px; color: #4b5563;">Google sign-in was not authorized: ${error}</p>
              <button onclick="window.close()" style="margin-top: 16px; padding: 8px 16px; background-color: #ef4444; color: white; border: none; border-radius: 8px; cursor: pointer;">Close Window</button>
            </div>
          </body>
        </html>
      `);
    }

    if (!code) {
      return res.status(400).send("Authorization code is missing.");
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret || clientId === "MY_GOOGLE_CLIENT_ID" || clientSecret === "MY_GOOGLE_CLIENT_SECRET") {
      return res.send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding-top: 50px; background-color: #fcfbfa; color: #1e293b;">
            <div style="max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); text-align: left;">
              <h3 style="color: #ea580c; margin-top: 0; text-align: center;">⚙ Google Credentials Configuration Required</h3>
              <p style="font-size: 14px; color: #475569; line-height: 1.6;">
                The application needs your custom Google Cloud Client ID and Secret to execute Sheets syncing.
              </p>
              <ol style="font-size: 13px; color: #475569; padding-left: 20px; line-height: 1.6;">
                <li>Create an OAuth2 credential at the <a href="https://console.cloud.google.com/apis/credentials" target="_blank" style="color: #2563eb; font-weight: 500;">Google Cloud Console</a>.</li>
                <li>Set the Authorized Redirect URI to:<br>
                   <code style="display: block; background: #f1f5f9; padding: 6px; margin: 6px 0; border-radius: 6px; font-family: monospace; word-break: break-all;">
                     https://${req.get("host") || "localhost:3000"}/auth/callback
                   </code>
                </li>
                <li>Add the following environment variables to your <strong>AI Studio Workspace Secrets</strong>:
                  <ul style="padding-left: 15px; margin-top: 4px;">
                    <li><code>GOOGLE_CLIENT_ID</code></li>
                    <li><code>GOOGLE_CLIENT_SECRET</code></li>
                  </ul>
                </li>
              </ol>
              <div style="text-align: center; margin-top: 20px;">
                <button onclick="window.close()" style="padding: 8px 16px; background-color: #475569; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 500;">Dismiss</button>
              </div>
            </div>
          </body>
        </html>
      `);
    }

    // Determine target redirect URI (it must match what was sent to authorize endpoint)
    const host = req.get("host") || "localhost:3000";
    const isSsl = host.includes(".run.app") || req.secure;
    const redirectUri = `${isSsl ? "https" : "http"}://${host}/auth/callback`;

    try {
      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: code as string,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
        }).toString(),
      });

      if (!response.ok) {
        const errData = await response.text();
        throw new Error(`Token exchange failed: ${response.status} - ${errData}`);
      }

      const tokens = await response.json();

      res.send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding-top: 60px; background-color: #f1f5f9; color: #1e293b;">
            <div style="max-width: 400px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);">
              <div style="font-size: 36px; margin-bottom: 12px;">🌱</div>
              <h3 style="color: #059669; margin: 0 0 8px 0; font-size: 18px;">Google Sheets Authorized!</h3>
              <p style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
                MindSpace has successfully synchronized your security token with Google Sheets.
              </p>
              <div style="font-size: 11px; color: #94a3b8; font-family: monospace;">This popup will close automatically...</div>
              <script>
                if (window.opener) {
                  window.opener.postMessage({
                    type: "GOOGLE_AUTH_SUCCESS",
                    payload: {
                      accessToken: "${tokens.access_token}",
                      refreshToken: "${tokens.refresh_token || ""}",
                      expiresIn: ${tokens.expires_in || 3600},
                      timestamp: Date.now()
                    }
                  }, "*");
                  setTimeout(function() {
                    window.close();
                  }, 1200);
                } else {
                  document.write('<p style="font-size: 14px; font-weight: 500; color: #059669; margin-top: 15px;">Connection completed! You can now close this window safely.</p>');
                }
              </script>
            </div>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error("Token exchange failed:", err);
      res.status(500).send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding-top: 50px; background-color: #fcfbfa; color: #7f1d1d;">
            <div style="max-width: 450px; margin: 0 auto; padding: 24px; border: 1px solid #fee2e2; border-radius: 16px; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
              <h3 style="margin-bottom: 8px;">❌ Token Exchange Failure</h3>
              <p style="font-size: 14px; color: #4b5563;">An error occurred while linking to Google: ${err.message}</p>
              <button onclick="window.close()" style="margin-top: 16px; padding: 8px 16px; background-color: #ef4444; color: white; border: none; border-radius: 8px; cursor: pointer;">Close Window</button>
            </div>
          </body>
        </html>
      `);
    }
  });

  // API endpoint to refresh Google Sheets Token using Client Secret securely from server side
  app.post("/api/auth/google/refresh", async (req, res) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(400).json({ error: "refreshToken is required." });
      }

      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

      if (!clientId || !clientSecret || clientId === "MY_GOOGLE_CLIENT_ID" || clientSecret === "MY_GOOGLE_CLIENT_SECRET") {
        return res.status(400).json({ error: "Google client credentials are not configured in workspace." });
      }

      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: refreshToken,
          grant_type: "refresh_token",
        }).toString(),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Refresh token failed: ${response.status} - ${errText}`);
      }

      const tokens = await response.json();
      res.json({
        accessToken: tokens.access_token,
        expiresIn: tokens.expires_in || 3600,
      });
    } catch (err: any) {
      console.error("Refresh token failed:", err);
      res.status(500).json({ error: err.message || "An error occurred during Google token refresh." });
    }
  });

  // Serve static files in production or set up Vite middleware in development

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MindSpace Server listening on http://localhost:${PORT} (${isProd ? "production" : "development"} mode)`);
  });
}

startServer();
