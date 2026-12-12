import { useCallback, useState } from "react";
import { loadJson, saveJson } from "../lib/storage";

// `normalize` repairs or upgrades whatever is stored (older formats, hand-edited data) before it is used.
export function usePersistentState<T>(key: string, initial: T, normalize?: (raw: unknown) => T) {
  const [value, setValue] = useState<T>(() => (normalize ? normalize(loadJson<unknown>(key, initial)) : loadJson<T>(key, initial)));
  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        saveJson(key, resolved);
        return resolved;
      });
    },
    [key]
  );
  return [value, update] as const;
}
