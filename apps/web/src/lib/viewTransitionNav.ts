import { flushSync } from "react-dom";
import type { NavigateFunction, NavigateOptions } from "react-router-dom";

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
  const start = (document as unknown as { startViewTransition?: (cb: () => void) => unknown })
    .startViewTransition;
  if (typeof start !== "function") {
    navigate(to, options);
    return;
  }
  try {
    start.call(document, () => {
      flushSync(() => {
        navigate(to, options);
      });
    });
  } catch {
    navigate(to, options);
  }
}
