import { useCallback, useEffect, useRef } from "react";
import { flushSync } from "react-dom";

import { easings, prefersReducedMotion } from "@/animations/presets";
import { useTheme } from "@/theme/ThemeProvider";
import { THEME_COLORS, type Theme } from "@/theme/theme";

type Origin = { x: number; y: number };

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition: () => void;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

function originFromRect(rect: DOMRect): Origin {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function revealRadius(origin: Origin) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  return Math.hypot(
    Math.max(origin.x, width - origin.x),
    Math.max(origin.y, height - origin.y),
  );
}

/**
 * Theme switching with an origin-aware circular reveal.
 *
 * Primary path: the View Transitions API snapshots the old theme and paints the
 * new theme inside a circle that grows from the exact click position. Fallback:
 * a same-colour iris overlay covers the page before the theme is swapped, so
 * the intermediate frame is never an incorrect mix of both themes.
 */
export function useThemeReveal() {
  const { theme, setTheme } = useTheme();
  const inFlightRef = useRef(false);
  const activeTransitionRef = useRef<ViewTransitionLike | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const fallbackAnimationRef = useRef<Animation | null>(null);

  const cleanupFallback = useCallback(() => {
    fallbackAnimationRef.current?.cancel();
    fallbackAnimationRef.current = null;
    overlayRef.current?.remove();
    overlayRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      activeTransitionRef.current?.skipTransition();
      activeTransitionRef.current = null;
      cleanupFallback();
    };
  }, [cleanupFallback]);

  const revealTheme = useCallback(
    (next: Theme, event?: { clientX?: number; clientY?: number; currentTarget?: EventTarget | null }) => {
      if (next === theme) return;

      let origin: Origin = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      if (typeof event?.clientX === "number" && typeof event.clientY === "number" && (event.clientX !== 0 || event.clientY !== 0)) {
        origin = { x: event.clientX, y: event.clientY };
      } else if (event?.currentTarget instanceof Element) {
        origin = originFromRect(event.currentTarget.getBoundingClientRect());
      }

      if (prefersReducedMotion()) {
        activeTransitionRef.current?.skipTransition();
        cleanupFallback();
        inFlightRef.current = false;
        setTheme(next);
        return;
      }

      // Rapid toggles should never queue behind a running animation.
      if (inFlightRef.current) {
        activeTransitionRef.current?.skipTransition();
        activeTransitionRef.current = null;
        cleanupFallback();
        inFlightRef.current = false;
        setTheme(next);
        return;
      }

      const radius = revealRadius(origin);
      const doc = document as ViewTransitionDocument;

      if (typeof doc.startViewTransition === "function") {
        inFlightRef.current = true;
        let transition: ViewTransitionLike;
        try {
          transition = doc.startViewTransition(() => {
            flushSync(() => setTheme(next));
          });
          activeTransitionRef.current = transition;
        } catch {
          inFlightRef.current = false;
          activeTransitionRef.current = null;
          setTheme(next);
          return;
        }

        transition.ready
          .then(() => {
            document.documentElement.animate(
              [
                { clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` },
                { clipPath: `circle(${radius}px at ${origin.x}px ${origin.y}px)` },
              ],
              {
                duration: 560,
                easing: `cubic-bezier(${easings.out.join(", ")})`,
                pseudoElement: "::view-transition-new(root)",
              } as KeyframeAnimationOptions,
            );
          })
          .catch(() => {
            // A transition cancelled by a rapid second click is fine; the
            // second click already applied its theme immediately.
          });

        transition.finished
          .catch(() => {
            // Cancelled view transition already fell back cleanly.
          })
          .finally(() => {
            if (activeTransitionRef.current === transition) {
              activeTransitionRef.current = null;
              inFlightRef.current = false;
            }
          });
        return;
      }

      // Graceful fallback for browsers without View Transitions.
      cleanupFallback();
      inFlightRef.current = true;
      const overlay = document.createElement("div");
      overlay.setAttribute("aria-hidden", "true");
      overlay.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:9998",
        "pointer-events:none",
        `background:${THEME_COLORS[next]}`,
        `clip-path:circle(0px at ${origin.x}px ${origin.y}px)`,
      ].join(";");
      document.body.appendChild(overlay);
      overlayRef.current = overlay;

      const animation = overlay.animate(
        [
          { clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` },
          { clipPath: `circle(${radius}px at ${origin.x}px ${origin.y}px)` },
        ],
        { duration: 460, easing: `cubic-bezier(${easings.out.join(", ")})`, fill: "forwards" },
      );
      fallbackAnimationRef.current = animation;

      animation.finished
        .then(() => {
          setTheme(next);
          const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 180,
            easing: "ease-out",
            fill: "forwards",
          });
          return fade.finished;
        })
        .catch(() => {
          setTheme(next);
        })
        .finally(() => {
          cleanupFallback();
          inFlightRef.current = false;
        });
    },
    [cleanupFallback, setTheme, theme],
  );

  return { theme, revealTheme };
}
