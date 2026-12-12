export type ThemeChoice = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "lekkaloop-theme";

/** Browser-chrome colours (address bar, status bar) for each theme. */
export const THEME_COLORS = { light: "#fbf8f3", dark: "#0b0e18" } as const;

export function parseThemeChoice(v: unknown): ThemeChoice {
  return v === "light" || v === "dark" || v === "system" ? v : "system";
}

export function resolveTheme(choice: ThemeChoice, systemDark: boolean): ResolvedTheme {
  if (choice === "system") return systemDark ? "dark" : "light";
  return choice;
}

export function applyTheme(root: HTMLElement, t: ResolvedTheme): void {
  root.classList.toggle("dark", t === "dark");
  root.style.colorScheme = t;
}

/**
 * Runs in <head> before first paint (with the CSP nonce), so the page never flashes the wrong theme.
 * Self-contained ES5: only `document`, `localStorage` and `matchMedia` are used as globals.
 */
export const THEME_INIT_SCRIPT = `(function(){var c=null;try{c=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})}catch(e){}if(c!=="light"&&c!=="dark"){c="system"}var d=c==="dark";if(c==="system"){try{d=matchMedia("(prefers-color-scheme: dark)").matches}catch(e){}}var r=document.documentElement;if(d){r.classList.add("dark")}else{r.classList.remove("dark")}r.style.colorScheme=d?"dark":"light"})()`;
