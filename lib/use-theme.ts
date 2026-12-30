"use client";

import { useCallback, useSyncExternalStore } from "react";

export type Theme = "paper" | "night";

const EVENT = "verbit-theme-change";

function read(): Theme {
  if (typeof document === "undefined") return "paper";
  return document.documentElement.dataset.theme === "night" ? "night" : "paper";
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => "paper" as Theme);

  const setTheme = useCallback((next: Theme) => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("verbit-theme", next);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const toggle = useCallback(() => {
    setTheme(read() === "night" ? "paper" : "night");
  }, [setTheme]);

  return { theme, setTheme, toggle };
}
