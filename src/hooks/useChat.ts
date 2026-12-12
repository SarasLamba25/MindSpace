import { useCallback, useMemo, useRef, useState } from "react";
import type { Message } from "../types";
import { STORAGE_KEYS } from "../constants";
import type { Phase } from "../shared/phases";
import { usePersistentState } from "./usePersistentState";

const makeMessage = (role: Message["role"], text: string, analysis?: Message["analysis"]): Message => ({
  id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  role,
  text,
  timestamp: new Date().toISOString(),
  analysis,
});

// `cyclePhase` is only passed when the user opted in to sharing it with the companion.
export function useChat(defaultGreeting: string, cyclePhase?: Phase) {
  const phaseRef = useRef(cyclePhase);
  phaseRef.current = cyclePhase;
  const [messages, setMessages] = usePersistentState<Message[]>(STORAGE_KEYS.chats, []);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);

  // First launch: seed the greeting.
  const seed = useMemo(() => [makeMessage("model", defaultGreeting)], [defaultGreeting]);
  const shown = messages.length > 0 ? messages : seed;

  const request = useCallback(
    async (history: Message[]) => {
      setIsLoading(true);
      setApiError(null);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chatHistory: history.map((m) => ({ role: m.role, text: m.text })), cyclePhase: phaseRef.current }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `Server error (${res.status})`);
        }
        const data = await res.json();
        if (data.crisis) setCrisis(true);
        setMessages([...history, makeMessage("model", data.text, data.analysis)]);
      } catch (err: any) {
        setApiError(err?.message || "Connection interrupted. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [setMessages]
  );

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;
      const history = [...shown, makeMessage("user", trimmed)];
      setMessages(history);
      void request(history);
    },
    [isLoading, shown, setMessages, request]
  );

  // Re-asks for a reply to the last user message (the message is already saved).
  const retry = useCallback(() => {
    if (isLoading) return;
    if (shown[shown.length - 1]?.role === "user") void request(shown);
    else setApiError(null);
  }, [isLoading, shown, request]);

  const reset = useCallback(
    (greeting: string) => {
      setMessages([makeMessage("model", greeting)]);
      setApiError(null);
      setCrisis(false);
    },
    [setMessages]
  );

  return { messages: shown, isLoading, apiError, crisis, dismissCrisis: () => setCrisis(false), send, retry, reset };
}
