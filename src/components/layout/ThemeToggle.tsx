"use client";

import { useSyncExternalStore } from "react";

export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "theme-preference";

const order: ThemePreference[] = ["system", "light", "dark"];
const labels: Record<ThemePreference, string> = {
  system: "Theme: match system",
  light: "Theme: light",
  dark: "Theme: dark",
};

function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function applyPreference(preference: ThemePreference) {
  const root = document.documentElement;
  if (preference === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", preference);
  try {
    if (preference === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage can be unavailable (private mode); the theme still applies for this page.
  }
  for (const listener of listeners) listener();
}

/** Cycles system, light and dark themes. The choice is stored on this device only. */
export function ThemeToggle() {
  // null on the server: the stored choice is only known in the browser.
  const preference = useSyncExternalStore<ThemePreference | null>(subscribe, readPreference, () => null);

  if (preference === null) {
    return <span className="inline-block h-11 w-11" aria-hidden="true" />;
  }

  const next = order[(order.indexOf(preference) + 1) % order.length];

  return (
    <button
      type="button"
      onClick={() => {
        applyPreference(next);
      }}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
      aria-label={`${labels[preference]}. Switch to ${next}.`}
      title={labels[preference]}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8" />
        {preference === "dark" ? (
          <path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" />
        ) : preference === "light" ? null : (
          <path d="M12 4v16" />
        )}
      </svg>
    </button>
  );
}

/**
 * Inline script that applies the stored theme before first paint, avoiding a
 * flash of the wrong theme. Kept tiny and static (no user input).
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})();`;
