import { useCallback, useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";

type HoldToConfirmOptions = {
  duration?: number;
  onConfirm: () => void;
  disabled?: boolean;
};

/**
 * Progress-based press-and-hold. Release before completion cancels instantly,
 * and a new attempt can start from zero without waiting for a reverse animation.
 */
export function useHoldToConfirm({
  duration = 1400,
  onConfirm,
  disabled = false,
}: HoldToConfirmOptions) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const frameRef = useRef(0);
  const startRef = useRef(0);
  const holdingRef = useRef(false);
  const confirmRef = useRef(onConfirm);
  const reduceMotion = useReducedMotion();
  confirmRef.current = onConfirm;

  const cancel = useCallback(() => {
    window.cancelAnimationFrame(frameRef.current);
    holdingRef.current = false;
    setHolding(false);
    setProgress(0);
  }, []);

  const start = useCallback(() => {
    if (disabled || holdingRef.current) return;
    if (reduceMotion) {
      onConfirm();
      return;
    }
    holdingRef.current = true;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      if (!holdingRef.current) return;
      const ratio = Math.min(1, (now - startRef.current) / duration);
      setProgress(ratio);
      if (ratio < 1) {
        frameRef.current = window.requestAnimationFrame(tick);
        return;
      }
      holdingRef.current = false;
      setHolding(false);
      confirmRef.current();
      window.setTimeout(() => setProgress(0), 320);
    };
    frameRef.current = window.requestAnimationFrame(tick);
  }, [disabled, duration, onConfirm, reduceMotion]);

  useEffect(
    () => () => {
      window.cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  return { progress, holding, start, cancel };
}
