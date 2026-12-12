import type { Transition } from "motion/react";

/**
 * Shared timing and easing conventions for the Fsociety interaction layer.
 *
 * Keep motion short and understated: the storefront is atmospheric, not playful.
 * Interactive springs must be interruptible, so prefer motion's spring
 * transitions (or CSS transitions) over chained timelines for state changes.
 */
export const durations = {
  instant: 0.08,
  fast: 0.16,
  base: 0.26,
  slow: 0.42,
  reveal: 0.56,
} as const;

export const easings = {
  out: [0.16, 1, 0.3, 1] as const,
  spring: [0.34, 1.56, 0.64, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};

/** Standard enter transition for content that fades or slides into place. */
export const enterTransition: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 34,
  mass: 0.6,
};

/** Shared layout animation used by grids, tabs and reorderable lists. */
export const layoutTransition: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 38,
  mass: 0.55,
};

/** Slightly slower spring for page-level movement. */
export const pageTransition: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 36,
  mass: 0.7,
};

export const pressTransition: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 32,
  mass: 0.4,
};

export const reducedMotionTransition: Transition = { duration: 0.01 };

export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function prefersCoarsePointer() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  return window.matchMedia("(hover: none), (pointer: coarse)").matches;
}
