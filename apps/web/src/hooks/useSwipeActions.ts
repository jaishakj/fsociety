import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, PointerEventHandler } from "react";

import { easings } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type SwipeOptions = {
  actionWidth?: number;
  threshold?: number;
  disabled?: boolean;
};

/**
 * Touch swipe-to-reveal gesture. Horizontal movement is only claimed after the
 * gesture is clearly horizontal, leaving vertical page scrolling native.
 */
export function useSwipeActions({
  actionWidth = 92,
  threshold = 0.42,
  disabled = false,
}: SwipeOptions = {}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [open, setOpenState] = useState(false);
  const openRef = useRef(false);
  const offsetRef = useRef(0);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    base: number;
    axis: "x" | "y" | null;
    moved: boolean;
  } | null>(null);
  const suppressClickUntilRef = useRef(0);
  const reduceMotion = useReducedMotion();

  const setOpen = useCallback(
    (next: boolean, animate = true) => {
      openRef.current = next;
      setOpenState(next);
      const element = contentRef.current;
      if (!element) return;
      offsetRef.current = next ? -actionWidth : 0;
      element.style.transition = animate && !reduceMotion
        ? `transform 300ms cubic-bezier(${easings.out.join(", ")})`
        : "none";
      element.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
    },
    [actionWidth, reduceMotion],
  );

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;
    element.style.transform = `translate3d(${openRef.current ? -actionWidth : 0}px, 0, 0)`;
  }, [actionWidth]);

  const onPointerDown: PointerEventHandler<HTMLDivElement> = useCallback(
    (event) => {
      if (disabled || event.pointerType === "mouse" || event.button !== 0) return;
      const element = contentRef.current;
      if (!element || !element.contains(event.target as Node)) return;
      gestureRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        base: openRef.current ? -actionWidth : 0,
        axis: null,
        moved: false,
      };
      element.style.transition = "none";
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is best-effort; the gesture still works without it.
      }
    },
    [actionWidth, disabled],
  );

  const onPointerMove: PointerEventHandler<HTMLDivElement> = useCallback(
    (event) => {
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;

      if (!gesture.axis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        gesture.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (gesture.axis === "y") {
          gestureRef.current = null;
          return;
        }
      }

      const element = contentRef.current;
      if (!element) return;
      const next = Math.max(-actionWidth, Math.min(0, gesture.base + dx));
      if (Math.abs(next - gesture.base) > 2) gesture.moved = true;
      offsetRef.current = next;
      element.style.transform = `translate3d(${next}px, 0, 0)`;
    },
    [actionWidth],
  );

  const finish = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      gestureRef.current = null;
      if (gesture.moved) suppressClickUntilRef.current = performance.now() + 450;
      const cutoff = openRef.current ? -actionWidth * 0.72 : -actionWidth * threshold;
      const shouldOpen = offsetRef.current < cutoff;
      setOpen(shouldOpen);
      try {
        event.currentTarget.releasePointerCapture(gesture.pointerId);
      } catch {
        // Ignore browsers that already released the capture.
      }
    },
    [actionWidth, setOpen, threshold],
  );

  const cancel = useCallback(() => {
    gestureRef.current = null;
    setOpen(false);
  }, [setOpen]);

  const onClickCapture = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (performance.now() < suppressClickUntilRef.current) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (openRef.current) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    },
    [setOpen],
  );

  return {
    contentRef,
    open,
    openActions: useCallback(() => setOpen(true), [setOpen]),
    closeActions: useCallback(() => setOpen(false), [setOpen]),
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finish,
      onPointerCancel: cancel,
      onClickCapture,
    },
  };
}
