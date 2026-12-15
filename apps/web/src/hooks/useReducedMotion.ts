import { useReducedMotion as useMotionReducedMotion } from "motion/react";
import { useEffect } from "react";

import { usePreferencesStore } from "@/stores/preferencesStore";

/**
 * Single source of truth for reduced-motion checks inside React components.
 * Combines the OS `prefers-reduced-motion` media query with the user's explicit
 * in-app Accessibility preference (`system` | `reduce` | `full`).
 */
export function useReducedMotion() {
  const systemReduced = useMotionReducedMotion() ?? false;
  const preference = usePreferencesStore((state) => state.motionPreference);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (preference === "system") {
      delete document.documentElement.dataset.motion;
    } else {
      document.documentElement.dataset.motion = preference;
    }
  }, [preference]);

  if (preference === "reduce") return true;
  if (preference === "full") return false;
  return systemReduced;
}
