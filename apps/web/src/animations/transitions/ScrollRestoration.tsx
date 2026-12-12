import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Preserves scroll position for POP (browser back/forward) navigation and
 * starts fresh pages at the top, matching native browser behaviour.
 */
export function ScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positionsRef = useRef<Record<string, number>>({});
  const currentKeyRef = useRef(location.key);

  useEffect(() => {
    currentKeyRef.current = location.key;
    const onScroll = () => {
      positionsRef.current[currentKeyRef.current] = window.scrollY;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [location.key]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (navigationType === "POP") {
        window.scrollTo({ top: positionsRef.current[location.key] ?? 0, behavior: "auto" });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.key, navigationType]);

  return null;
}
