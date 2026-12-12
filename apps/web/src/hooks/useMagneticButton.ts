import { useCallback, useEffect, useRef } from "react";
import type { PointerEventHandler } from "react";

import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type MagneticOptions = {
  strength?: number;
  disabled?: boolean;
};

/**
 * Subtle magnetic pull for desktop pointer devices. The movement is applied to
 * the wrapper element (not the button's own transform) so click targets and
 * focus rings remain exact.
 */
export function useMagneticButton<T extends HTMLElement>({
  strength = 7,
  disabled = false,
}: MagneticOptions = {}) {
  const ref = useRef<T>(null);
  const frameRef = useRef(0);
  const targetRef = useRef({ x: 0, y: 0 });
  const rectRef = useRef<DOMRect | null>(null);
  const coarse = useCoarsePointer();
  const reduceMotion = useReducedMotion();

  const apply = useCallback(() => {
    frameRef.current = 0;
    const element = ref.current;
    if (!element) return;
    element.style.transform = `translate3d(${targetRef.current.x}px, ${targetRef.current.y}px, 0)`;
  }, []);

  const onPointerEnter: PointerEventHandler<T> = useCallback(
    (event) => {
      if (disabled || coarse || reduceMotion || event.pointerType !== "mouse") return;
      rectRef.current = event.currentTarget.getBoundingClientRect();
    },
    [coarse, disabled, reduceMotion],
  );

  const onPointerMove: PointerEventHandler<T> = useCallback(
    (event) => {
      if (disabled || coarse || reduceMotion || event.pointerType !== "mouse") return;
      const rect = rectRef.current ?? event.currentTarget.getBoundingClientRect();
      const x = ((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * strength;
      const y = ((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * strength;
      targetRef.current = {
        x: Math.max(-strength, Math.min(strength, x)),
        y: Math.max(-strength, Math.min(strength, y)),
      };
      if (!frameRef.current) frameRef.current = window.requestAnimationFrame(apply);
    },
    [apply, coarse, disabled, reduceMotion, strength],
  );

  const reset = useCallback(() => {
    targetRef.current = { x: 0, y: 0 };
    rectRef.current = null;
    const element = ref.current;
    if (element) element.style.transform = "translate3d(0, 0, 0)";
  }, []);

  const onPointerLeave: PointerEventHandler<T> = useCallback(
    (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      reset();
    },
    [reset],
  );

  useEffect(
    () => () => {
      window.cancelAnimationFrame(frameRef.current);
      reset();
    },
    [reset],
  );

  return { ref, handlers: { onPointerEnter, onPointerMove, onPointerLeave } };
}
