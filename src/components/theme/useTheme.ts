"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  THEME_STORAGE_KEY,
  applyTheme,
  parseThemeChoice,
  resolveTheme,
  type ResolvedTheme,
  type ThemeChoice,
} from "@/lib/theme";
import { runThemeTransition } from "./transition";

const CHANGE_EVENT = "lekkaloop-theme-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

// Used when storage is blocked (e.g. private browsing): the choice lasts for this page session.
let memoryChoice: ThemeChoice | null = null;

function readChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored !== null) return parseThemeChoice(stored);
  } catch {
    // fall through to the in-memory choice
  }
  return memoryChoice ?? "system";
}

function systemDark(): boolean {
  return matchMedia(DARK_QUERY).matches;
}

function subscribe(onChange: () => void): () => void {
  const mq = matchMedia(DARK_QUERY);
  mq.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    mq.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

const noopSubscribe = () => () => {};

// Snapshots are strings so React can compare them by value.
const getSnapshot = () => {
  const choice = readChoice();
  return `${choice}:${resolveTheme(choice, systemDark())}`;
};
const getServerSnapshot = () => "system:light";

export function useTheme(): {
  choice: ThemeChoice;
  resolved: ResolvedTheme;
  setChoice: (c: ThemeChoice, origin?: { x: number; y: number }) => void;
} {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [choice, resolved] = snapshot.split(":") as [ThemeChoice, ResolvedTheme];
  // False only while hydrating, when `resolved` is the server's guess ("light"), not the real theme.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  // Keeps <html> in step when the device setting or another tab changes the theme. Never applies the
  // server's guess: the pre-paint script already set the real theme.
  useEffect(() => {
    if (hydrated) applyTheme(document.documentElement, resolved);
  }, [hydrated, resolved]);

  const setChoice = useCallback((c: ThemeChoice, origin?: { x: number; y: number }) => {
    memoryChoice = c;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, c);
    } catch {
      // storage blocked: memoryChoice carries it
    }
    const next = resolveTheme(c, systemDark());
    const apply = () => {
      applyTheme(document.documentElement, next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    };
    if (document.documentElement.classList.contains("dark") === (next === "dark")) apply();
    else runThemeTransition(apply, origin);
  }, []);

  return { choice, resolved, setChoice };
}
