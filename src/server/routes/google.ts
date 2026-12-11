import { Router, type Request } from "express";
import crypto from "node:crypto";
import { config, isConfigured } from "../config";
import { escapeHtml, popupPage, safeJson } from "../html";

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const STATE_TTL_MS = 10 * 60 * 1000;
const pendingStates = new Map<string, number>();

function issueState(): string {
  const now = Date.now();
  for (const [s, exp] of pendingStates) if (exp <= now) pendingStates.delete(s);
  const state = crypto.randomBytes(24).toString("hex");
  pendingStates.set(state, now + STATE_TTL_MS);
  return state;
}

function consumeState(state: unknown): boolean {
  if (typeof state !== "string") return false;
  const exp = pendingStates.get(state);
  pendingStates.delete(state);
  return !!exp && exp > Date.now();
}

export function getOrigin(req: Request): string {
  if (isConfigured(config.appUrl)) {
    try {
      return new URL(config.appUrl).origin;
    } catch {
      /* fall back to the request host */
    }
  }
  return `${req.protocol}://${req.get("host")}`;
}

const redirectUriFor = (req: Request) => `${getOrigin(req)}/auth/callback`;
const credentials = () =>
  isConfigured(config.googleClientId) && isConfigured(config.googleClientSecret)
    ? { id: config.googleClientId, secret: config.googleClientSecret }
    : null;

export const googleRouter = Router();

googleRouter.get("/api/auth/google/url", (req, res) => {
  const creds = credentials();
  if (!creds) return res.json({ missingKeys: true });
  const params = new URLSearchParams({
    client_id: creds.id,
    redirect_uri: redirectUriFor(req),
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    state: issueState(),
  });
  res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` });
});

googleRouter.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
  const { code, error, state } = req.query;

  if (error) {
    return res.send(popupPage({ icon: "❌", title: "Authentication cancelled", titleColor: "#b91c1c", bodyHtml: `Google sign-in was not authorized: ${escapeHtml(error)}`, closeLabel: "Close window" }));
  }
  if (typeof code !== "string" || !code) {
    return res.status(400).send(popupPage({ icon: "❌", title: "Missing authorization code", titleColor: "#b91c1c", bodyHtml: "Please close this window and try again.", closeLabel: "Close window" }));
  }
  if (!consumeState(state)) {
    return res.status(400).send(popupPage({ icon: "❌", title: "Sign-in expired", titleColor: "#b91c1c", bodyHtml: "This sign-in attempt is invalid or expired. Please close this window and start again.", closeLabel: "Close window" }));
  }

  const creds = credentials();
  if (!creds) {
    return res.send(popupPage({ icon: "⚙️", title: "Google credentials required", titleColor: "#ea580c", bodyHtml: "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server environment, then restart.", closeLabel: "Dismiss" }));
  }

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: creds.id,
        client_secret: creds.secret,
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUriFor(req),
      }),
    });
    if (!response.ok) throw new Error(`Token exchange failed (${response.status})`);
    const tokens = await response.json();

    const message = {
      type: "GOOGLE_AUTH_SUCCESS",
      payload: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || "",
        expiresIn: tokens.expires_in || 3600,
        timestamp: Date.now(),
      },
    };
    // The message is only delivered to our own origin, never "*".
    const script = `
      var msg = ${safeJson(message)};
      if (window.opener) {
        window.opener.postMessage(msg, ${safeJson(getOrigin(req))});
        setTimeout(function () { window.close(); }, 1200);
      }`;
    res.send(popupPage({ icon: "🌱", title: "Google Sheets authorized", titleColor: "#059669", bodyHtml: "MindSpace is connected. This window will close automatically.", script }));
  } catch (err: any) {
    console.error("[google] token exchange failed:", err?.message ?? err);
    res.status(500).send(popupPage({ icon: "❌", title: "Could not link Google", titleColor: "#b91c1c", bodyHtml: "Something went wrong while linking your account. Please close this window and try again.", closeLabel: "Close window" }));
  }
});

googleRouter.post("/api/auth/google/refresh", async (req, res) => {
  const refreshToken = req.body?.refreshToken;
  if (typeof refreshToken !== "string" || !refreshToken) {
    return res.status(400).json({ error: "refreshToken is required." });
  }
  const creds = credentials();
  if (!creds) return res.status(400).json({ error: "Google client credentials are not configured on the server." });

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: creds.id, client_secret: creds.secret, refresh_token: refreshToken, grant_type: "refresh_token" }),
    });
    if (!response.ok) throw new Error(`Refresh failed (${response.status})`);
    const tokens = await response.json();
    res.json({ accessToken: tokens.access_token, expiresIn: tokens.expires_in || 3600 });
  } catch (err: any) {
    console.error("[google] refresh failed:", err?.message ?? err);
    res.status(502).json({ error: "Could not refresh the Google session. Please reconnect." });
  }
});
