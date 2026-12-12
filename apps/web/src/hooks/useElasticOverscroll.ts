import { useEffect, useRef } from "react";

import { easings } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Axis = "x" | "y";

/**
 * Adds a small elastic resistance when a touch scroll reaches either end.
 * Native scrolling remains untouched inside the list; only the overdrag edge
 * is translated and springs back.
 */
export function useElasticOverscroll<T extends HTMLElement>(axis: Axis = "y") {
  const scrollRef = useRef<T>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    if (!scroller || !content || reduceMotion) return;
    if (typeof window.matchMedia !== "function") return;
    if (!window.matchMedia("(pointer: coarse)").matches) return;

    let startX = 0;
    let startY = 0;
    let startScroll = 0;
    let lockedAxis: Axis | null = null;
    let translated = false;
    let animation: Animation | null = null;

    const begin = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startScroll = axis === "x" ? scroller.scrollLeft : scroller.scrollTop;
      lockedAxis = null;
      content.style.transition = "none";
    };

    const move = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!lockedAxis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        lockedAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (lockedAxis !== axis) return;

      const delta = axis === "x" ? dx : dy;
      const maxScroll =
        axis === "x"
          ? scroller.scrollWidth - scroller.clientWidth
          : scroller.scrollHeight - scroller.clientHeight;
      const atStart = startScroll <= 0;
      const atEnd = startScroll >= maxScroll - 1;
      const overdragging = (atStart && delta > 0) || (atEnd && delta < 0);
      if (!overdragging) {
        if (translated) {
          content.style.transform = "";
          translated = false;
        }
        return;
      }

      if (event.cancelable) event.preventDefault();
      const distance = Math.tanh(delta / 80) * 44;
      content.style.transform =
        axis === "x" ? `translate3d(${distance}px, 0, 0)` : `translate3d(0, ${distance}px, 0)`;
      translated = true;
    };

    const end = () => {
      lockedAxis = null;
      if (!translated) return;
      translated = false;
      const from = content.style.transform;
      animation?.cancel();
      animation = content.animate(
        [{ transform: from }, { transform: "translate3d(0, 0, 0)" }],
        { duration: 440, easing: `cubic-bezier(${easings.out.join(", ")})` },
      );
      animation.onfinish = () => {
        content.style.transform = "";
        content.style.transition = "";
        animation = null;
      };
    };

    scroller.addEventListener("touchstart", begin, { passive: true });
    scroller.addEventListener("touchmove", move, { passive: false });
    scroller.addEventListener("touchend", end, { passive: true });
    scroller.addEventListener("touchcancel", end, { passive: true });

    return () => {
      animation?.cancel();
      scroller.removeEventListener("touchstart", begin);
      scroller.removeEventListener("touchmove", move);
      scroller.removeEventListener("touchend", end);
      scroller.removeEventListener("touchcancel", end);
      content.style.transform = "";
      content.style.transition = "";
    };
  }, [axis, reduceMotion]);

  return { scrollRef, contentRef };
}
