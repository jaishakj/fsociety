import { flushSync } from "react-dom";
import type { NavigateFunction, NavigateOptions } from "react-router-dom";

interface DocumentWithViewTransition extends Document {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
}

/**
 * Triggers a browser View Transition for shared-element card morphs when supported,
 * and falls back cleanly to standard SPA navigation otherwise.
 * Never throws or blocks interaction.
 */
export function navigateWithSharedElement(
  navigate: NavigateFunction,
  to: string,
  options?: NavigateOptions,
  reduceMotion = false,
): void {
  if (typeof document === "undefined" || reduceMotion) {
    navigate(to, options);
    return;
  }
  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition !== "function") {
    navigate(to, options);
    return;
  }
  try {
    doc.startViewTransition(() => {
      flushSync(() => {
        navigate(to, options);
      });
    });
  } catch {
    navigate(to, options);
  }
}
