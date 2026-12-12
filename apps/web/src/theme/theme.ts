export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "fsociety.theme";

export const THEME_COLORS: Record<Theme, string> = {
  dark: "#0B0B0E",
  light: "#F2EFE8",
};

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

export function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {
    // Storage can be unavailable in private browsing. Keep the product's
    // original dark identity as the safe default.
  }
  return "dark";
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
    // Persisting is best-effort; the active theme still applies for this page.
  }
}
