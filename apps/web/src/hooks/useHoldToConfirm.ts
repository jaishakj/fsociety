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
  const resetTimerRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const holdingRef = useRef(false);
  const confirmRef = useRef(onConfirm);
  const reduceMotion = useReducedMotion();
  confirmRef.current = onConfirm;

  const clearResetTimer = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    window.cancelAnimationFrame(frameRef.current);
    clearResetTimer();
    holdingRef.current = false;
    setHolding(false);
    setProgress(0);
  }, [clearResetTimer]);

  const start = useCallback(() => {
    if (disabled || holdingRef.current) return;
    clearResetTimer();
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
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        setProgress(0);
      }, 320);
    };
    frameRef.current = window.requestAnimationFrame(tick);
  }, [clearResetTimer, disabled, duration, onConfirm, reduceMotion]);

  useEffect(
    () => () => {
      window.cancelAnimationFrame(frameRef.current);
      clearResetTimer();
    },
    [clearResetTimer],
  );

  return { progress, holding, start, cancel };
}
