import { useCallback, useRef, type MutableRefObject } from "react";
import type { PointerEventHandler } from "react";

/**
 * Tracks the pointer inside an element and exposes CSS custom properties for a
 * subtle spotlight overlay. Only mousers get the effect; touch devices leave
 * the variables at their defaults and the overlay stays invisible.
 */
export function useMouseSpotlight<T extends HTMLElement>() {
  const ref = useRef<T | null>(null) as MutableRefObject<T | null>;
  const frameRef = useRef(0);
  const pointRef = useRef({ x: 50, y: 50 });

  const apply = useCallback(() => {
    frameRef.current = 0;
    const element = ref.current;
    if (!element) return;
    element.style.setProperty("--spot-x", `${pointRef.current.x}%`);
    element.style.setProperty("--spot-y", `${pointRef.current.y}%`);
    element.style.setProperty("--spot-opacity", "1");
  }, []);

  const onPointerMove: PointerEventHandler<T> = useCallback(
    (event) => {
      if (event.pointerType !== "mouse") return;
      const rect = event.currentTarget.getBoundingClientRect();
      pointRef.current = {
        x: ((event.clientX - rect.left) / rect.width) * 100,
        y: ((event.clientY - rect.top) / rect.height) * 100,
      };
      if (!frameRef.current) frameRef.current = window.requestAnimationFrame(apply);
    },
    [apply],
  );

  const onPointerLeave: PointerEventHandler<T> = useCallback(() => {
    window.cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
    ref.current?.style.setProperty("--spot-opacity", "0");
  }, []);

  return { ref, handlers: { onPointerMove, onPointerLeave } };
}
