import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";

type AnimatedCounterOptions = {
  duration?: number;
  decimals?: number;
};

/**
 * Interruptible number tween. New targets start from the currently displayed
 * value, so rapid updates never queue or jump backwards.
 */
export function useAnimatedCounter(
  target: number,
  { duration = 650, decimals = 0 }: AnimatedCounterOptions = {},
) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);
  const frameRef = useRef(0);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    window.cancelAnimationFrame(frameRef.current);

    if (reduceMotion) {
      valueRef.current = target;
      setValue(target);
      return;
    }

    const from = valueRef.current;
    if (from === target) return;

    const startedAt = performance.now();
    const tick = (now: number) => {
      const ratio = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      const next = from + (target - from) * eased;
      const rounded = decimals > 0 ? Number(next.toFixed(decimals)) : Math.round(next);
      valueRef.current = rounded;
      setValue(rounded);
      if (ratio < 1) {
        frameRef.current = window.requestAnimationFrame(tick);
      } else {
        valueRef.current = target;
        setValue(target);
      }
    };

    frameRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameRef.current);
  }, [decimals, duration, reduceMotion, target]);

  return value;
}
