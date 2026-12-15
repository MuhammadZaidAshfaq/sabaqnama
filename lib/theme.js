// Night mode for the signed-in app. "light" (default), "night", or "system" (follow the phone).
// Stored in this browser; a tiny inline script applies it before the first paint (no flash).
export const THEME_KEY = "sabaqnama:theme";

export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="night"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.dataset.theme="night"}catch(e){}`;

export function getTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "light";
  } catch {
    return "light";
  }
}

const EVENT = "sabaqnama:theme";

/** For useSyncExternalStore: whether night mode is showing right now. */
export const isNightNow = () => document.documentElement.dataset.theme === "night";
export function onThemeChange(cb) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function applyTheme(choice) {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // storage blocked: still apply for this visit
  }
  const night =
    choice === "night" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (night) document.documentElement.dataset.theme = "night";
  else delete document.documentElement.dataset.theme;
  window.dispatchEvent(new Event(EVENT));
}

/** Re-applies the saved choice (after client-side navigation into the app). Returns a cleanup
 * that removes night mode again, so pages outside the app (landing, login) stay light. */
export function syncTheme() {
  const choice = getTheme();
  const night =
    choice === "night" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (night) document.documentElement.dataset.theme = "night";
  window.dispatchEvent(new Event(EVENT));
  return () => {
    delete document.documentElement.dataset.theme;
  };
}
