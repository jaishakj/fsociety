export interface SpringState {
  value: number;
  velocity: number;
}

export interface BlinkState {
  phase: "idle" | "closing" | "hold" | "opening";
  timer: number;
  waitRemaining: number;
  doublePending: boolean;
  closedAmount: number;
}

export interface SaccadeState {
  timer: number;
  nextAt: number;
  x: number;
  y: number;
  holdingUntil: number;
}

export type MascotReactionMode = "normal" | "happy" | "surprised" | "starstruck" | "dizzy";

export const MAX_PHYSICS_DT_SEC = 0.05;

export function clampDt(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  return Math.min(MAX_PHYSICS_DT_SEC, elapsedMs / 1000);
}

/**
 * Exact analytical solution for a critically damped spring (zeta = 1).
 * Invariant to refresh rate (60Hz vs 120Hz produces matching trajectories).
 */
export function stepCriticalSpring(
  state: SpringState,
  target: number,
  omega: number,
  dt: number,
): number {
  if (dt <= 0) return state.value;
  const diff = state.value - target;
  const decay = Math.exp(-omega * dt);
  const coeff = state.velocity + omega * diff;
  state.value = target + (diff + coeff * dt) * decay;
  state.velocity = (state.velocity - omega * coeff * dt) * decay;
  return state.value;
}

/**
 * Fixed-substep damped spring for underdamped bounce/follow-through (ears, hair, squash).
 * Sub-stepping at <= 1/240s keeps 60Hz and 120Hz visually identical.
 */
export function stepDampedSpring(
  state: SpringState,
  target: number,
  omega: number,
  zeta: number,
  dt: number,
): number {
  if (dt <= 0) return state.value;
  const maxStep = 1 / 240;
  const steps = Math.max(1, Math.ceil(dt / maxStep));
  const subDt = dt / steps;
  const k = omega * omega;
  const c = 2 * zeta * omega;

  for (let i = 0; i < steps; i++) {
    const accel = -k * (state.value - target) - c * state.velocity;
    state.velocity += accel * subDt;
    state.value += state.velocity * subDt;
  }
  return state.value;
}

/**
 * Asymmetric breathing curve in [0, 1]: faster inhale (~36% of cycle),
 * gentler extended exhale (~64% of cycle).
 */
export function sampleAsymmetricBreath(timeSec: number, cycleSec = 2.6): number {
  const raw = (timeSec / cycleSec) % 1;
  const phase = raw < 0 ? raw + 1 : raw;
  const inhaleSplit = 0.36;
  if (phase < inhaleSplit) {
    const t = phase / inhaleSplit;
    return Math.sin(t * Math.PI * 0.5);
  }
  const t = (phase - inhaleSplit) / (1 - inhaleSplit);
  return 0.5 * (1 + Math.cos(t * Math.PI));
}

export function createBlinkState(random: () => number = Math.random): BlinkState {
  return {
    phase: "idle",
    timer: 0,
    waitRemaining: 1.6 + random() * 3.4,
    doublePending: false,
    closedAmount: 0,
  };
}

/**
 * Eased irregular blinking: ~60ms fast close, ~40ms hold, ~140ms slower open,
 * 2-6s irregular intervals, ~22% chance of an occasional quick double-blink.
 */
export function stepBlinkState(
  blink: BlinkState,
  dt: number,
  random: () => number = Math.random,
): number {
  if (dt <= 0) return blink.closedAmount;

  const closeDur = 0.06;
  const holdDur = 0.04;
  const openDur = 0.14;

  let remaining = dt;
  while (remaining > 0) {
    if (blink.phase === "idle") {
      if (remaining < blink.waitRemaining) {
        blink.waitRemaining -= remaining;
        blink.closedAmount = 0;
        remaining = 0;
      } else {
        remaining -= blink.waitRemaining;
        blink.phase = "closing";
        blink.timer = 0;
      }
    } else if (blink.phase === "closing") {
      const need = closeDur - blink.timer;
      if (remaining < need) {
        blink.timer += remaining;
        const t = blink.timer / closeDur;
        blink.closedAmount = t * t;
        remaining = 0;
      } else {
        remaining -= need;
        blink.phase = "hold";
        blink.timer = 0;
        blink.closedAmount = 1;
      }
    } else if (blink.phase === "hold") {
      const need = holdDur - blink.timer;
      if (remaining < need) {
        blink.timer += remaining;
        blink.closedAmount = 1;
        remaining = 0;
      } else {
        remaining -= need;
        blink.phase = "opening";
        blink.timer = 0;
      }
    } else {
      const need = openDur - blink.timer;
      if (remaining < need) {
        blink.timer += remaining;
        const t = blink.timer / openDur;
        const easeOut = 1 - Math.pow(1 - t, 3);
        blink.closedAmount = 1 - easeOut;
        remaining = 0;
      } else {
        remaining -= need;
        blink.closedAmount = 0;
        blink.phase = "idle";
        blink.timer = 0;
        if (!blink.doublePending && random() < 0.22) {
          blink.doublePending = true;
          blink.waitRemaining = 0.11;
        } else {
          blink.doublePending = false;
          blink.waitRemaining = 2.0 + random() * 4.0;
        }
      }
    }
  }

  return blink.closedAmount;
}

export function createSaccadeState(random: () => number = Math.random): SaccadeState {
  return {
    timer: 0,
    nextAt: 1.4 + random() * 1.8,
    x: 0,
    y: 0,
    holdingUntil: 0,
  };
}

export function stepSaccadeState(
  saccade: SaccadeState,
  dt: number,
  maxX: number,
  maxY: number,
  random: () => number = Math.random,
): { x: number; y: number } {
  saccade.timer += dt;
  if (saccade.timer >= saccade.nextAt) {
    // 35% chance to return cleanly toward center, otherwise subtle dart to a new spot
    if (random() < 0.35 && (saccade.x !== 0 || saccade.y !== 0)) {
      saccade.x = 0;
      saccade.y = 0;
    } else {
      const angle = random() * Math.PI * 2;
      const radius = 0.45 + random() * 0.45;
      saccade.x = Math.cos(angle) * maxX * radius;
      saccade.y = Math.sin(angle) * maxY * radius * 0.85;
    }
    saccade.holdingUntil = saccade.timer + 0.8 + random() * 1.4;
    saccade.nextAt = saccade.holdingUntil + 0.8 + random() * 2.0;
  }
  return { x: saccade.x, y: saccade.y };
}
