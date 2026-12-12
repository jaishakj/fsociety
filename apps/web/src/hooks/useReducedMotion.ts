import { useReducedMotion as useMotionReducedMotion } from "motion/react";

/**
 * Single source of truth for reduced-motion checks inside React components.
 * Mirrors `prefers-reduced-motion` and updates live when the OS setting changes.
 */
export function useReducedMotion() {
  return useMotionReducedMotion() ?? false;
}
