export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "fsociety.theme";

export const THEME_COLORS: Record<Theme, string> = {
  light: "#F0EDE1",
  dark: "#171512",
};

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

export function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {
    // Storage unavailable — default to Paper Cream.
  }
  return "light";
}

/**
 * Applies the theme synchronously so it can be called inside a
 * `startViewTransition` callback without an intermediate paint.
 */
export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[theme]);
}

export function persistTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Best-effort persistence.
  }
}
