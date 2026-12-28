/**
 * Shared motion tokens matching the specimen reel choreography.
 * Transform and opacity only; never apply spring overshoot to money.
 */
export const MOTION_DURATION = {
  micro: 0.16,
  standard: 0.32,
  expressive: 0.64,
  countUp: 0.9,
} as const;

export const MOTION_EASE = {
  outCubic: [0.215, 0.61, 0.355, 1] as const,
  moneyRoll: [0.22, 1, 0.36, 1] as const,
};

export const MOTION_SPRING = {
  pop: { type: "spring" as const, stiffness: 520, damping: 28, mass: 0.7 },
  drawer: { type: "spring" as const, stiffness: 420, damping: 38, mass: 0.9 },
};
