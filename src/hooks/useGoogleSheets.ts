import { useCallback, useEffect, useRef, useState } from "react";
import type { Message, MenstrualCycle } from "../types";
import { STORAGE_KEYS } from "../constants";
import { loadString, saveString } from "../lib/storage";

interface SyncInput {
  userName: string;
  messages: Message[];
  companionName: string;
  period: MenstrualCycle;
}

export function useGoogleSheets() {
  const [keysMissing, setKeysMissing] = useState(false);
  const [token, setToken] = useState<string | null>(() => loadString(STORAGE_KEYS.sheetsToken) || null);
  const [refreshToken, setRefreshToken] = useState<string | null>(() => loadString(STORAGE_KEYS.sheetsRefresh) || null);
  const [expiresAt, setExpiresAt] = useState<number>(() => Number(loadString(STORAGE_KEYS.sheetsExpiresAt, "0")) || 0);
  const [spreadsheetId, setSpreadsheetIdState] = useState<string>(() => loadString(STORAGE_KEYS.sheetsId));
  const [lastSynced, setLastSynced] = useState<string | null>(() => loadString(STORAGE_KEYS.sheetsLastSynced) || null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const successTimer = useRef<number | undefined>(undefined);

  const flashSuccess = useCallback(() => {
    setSuccess(true);
    window.clearTimeout(successTimer.current);
    successTimer.current = window.setTimeout(() => setSuccess(false), 3000);
  }, []);

  // Is the server configured for Google at all?
  useEffect(() => {
    fetch("/api/auth/google/url")
      .then((r) => r.json())
      .then((d) => setKeysMissing(!!d.missingKeys))
      .catch(() => setKeysMissing(false));
    return () => window.clearTimeout(successTimer.current);
  }, []);

  // Receive tokens from the OAuth popup. Only messages from our own origin are accepted.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "GOOGLE_AUTH_SUCCESS") return;
      const { accessToken, refreshToken: refresh, expiresIn, timestamp } = event.data.payload ?? {};
      if (typeof accessToken !== "string") return;
      const expiry = Number(timestamp) + Number(expiresIn) * 1000;
      setToken(accessToken);
      setExpiresAt(expiry);
      saveString(STORAGE_KEYS.sheetsToken, accessToken);
      saveString(STORAGE_KEYS.sheetsExpiresAt, String(expiry));
      if (refresh) {
        setRefreshToken(refresh);
        saveString(STORAGE_KEYS.sheetsRefresh, refresh);
      }
      setError(null);
      flashSuccess();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [flashSuccess]);

  const setSpreadsheetId = useCallback((id: string) => {
    setSpreadsheetIdState(id);
    saveString(STORAGE_KEYS.sheetsId, id);
  }, []);

  const disconnect = useCallback(() => {
    setToken(null);
    setRefreshToken(null);
    setExpiresAt(0);
    setSpreadsheetIdState("");
    setLastSynced(null);
    Object.values({
      a: STORAGE_KEYS.sheetsToken,
      b: STORAGE_KEYS.sheetsRefresh,
      c: STORAGE_KEYS.sheetsExpiresAt,
      d: STORAGE_KEYS.sheetsId,
      e: STORAGE_KEYS.sheetsLastSynced,
    }).forEach((k) => saveString(k, null));
  }, []);

  const getValidToken = useCallback(async (): Promise<string | null> => {
    if (!token) return null;
    if (Date.now() + 120_000 < expiresAt) return token;
    if (refreshToken) {
      try {
        const res = await fetch("/api/auth/google/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (res.ok) {
          const data = await res.json();
          const expiry = Date.now() + data.expiresIn * 1000;
          setToken(data.accessToken);
          setExpiresAt(expiry);
          saveString(STORAGE_KEYS.sheetsToken, data.accessToken);
          saveString(STORAGE_KEYS.sheetsExpiresAt, String(expiry));
          return data.accessToken;
        }
      } catch {
        /* fall through to disconnect */
      }
    }
    disconnect();
    return null;
  }, [token, expiresAt, refreshToken, disconnect]);

  const connect = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/auth/google/url");
      const data = await res.json();
      if (data.missingKeys) {
        setKeysMissing(true);
        return;
      }
      if (!data.url) throw new Error("The server did not return a Google sign-in link.");
      const w = 600;
      const h = 700;
      const popup = window.open(
        data.url,
        "google_sheets_auth_popup",
        `width=${w},height=${h},left=${window.screen.width / 2 - w / 2},top=${window.screen.height / 2 - h / 2}`
      );
      if (!popup) setError("Your browser blocked the sign-in popup. Please allow popups for this site and try again.");
    } catch (e: any) {
      setError(e?.message || "Could not start Google sign-in.");
    }
  }, []);

  const sync = useCallback(
    async ({ userName, messages, companionName, period }: SyncInput) => {
      if (isSyncing) return;
      setIsSyncing(true);
      setError(null);
      setSuccess(false);
      try {
        const valid = await getValidToken();
        if (!valid) throw new Error("You are not connected to Google yet. Please link your account first.");
        const { createMindSpaceSpreadsheet, syncDataToSpreadsheet } = await import("../lib/sheets");
        let id = spreadsheetId.trim();
        if (!id) {
          id = await createMindSpaceSpreadsheet(valid, userName);
          setSpreadsheetId(id);
        }
        await syncDataToSpreadsheet(valid, id, messages, companionName, period);
        const stamp = new Date().toLocaleString();
        setLastSynced(stamp);
        saveString(STORAGE_KEYS.sheetsLastSynced, stamp);
        flashSuccess();
      } catch (e: any) {
        setError(e?.message || "Something went wrong while uploading to Google Sheets.");
      } finally {
        setIsSyncing(false);
      }
    },
    [isSyncing, getValidToken, spreadsheetId, setSpreadsheetId, flashSuccess]
  );

  return { keysMissing, connected: !!token, spreadsheetId, setSpreadsheetId, lastSynced, isSyncing, success, error, connect, disconnect, sync };
}
