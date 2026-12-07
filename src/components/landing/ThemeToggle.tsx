"use client";

// Switches between the default "Red dark" theme and the "Pink light"
// theme by setting <html data-theme="light">. The choice is saved in
// localStorage; the inline script in app/layout.tsx re-applies it before
// first paint so a light-theme visitor never sees a dark flash on load.
// All the actual colours live in globals.css.
import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

export const THEME_STORAGE_KEY = "nexcore_theme";
type Theme = "dark" | "light";

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.add("theme-transition");
  if (theme === "light") root.dataset.theme = "light";
  else delete root.dataset.theme;
  root.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore - the theme still applies for this visit.
  }
  window.setTimeout(() => root.classList.remove("theme-transition"), 300);
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "dark" as Theme);
  const next: Theme = theme === "light" ? "dark" : "light";
  const label = theme === "light" ? "Switch to red dark theme" : "Switch to pink light theme";

  return (
    <button
      type="button"
      onClick={() => applyTheme(next)}
      aria-label={label}
      title={label}
      className={`p-2.5 rounded-full bg-white/[0.04] border border-white/10 text-zinc-300 hover:text-white hover:border-nx-brand/40 transition-colors cursor-pointer ${className}`}
    >
      {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
    </button>
  );
}
