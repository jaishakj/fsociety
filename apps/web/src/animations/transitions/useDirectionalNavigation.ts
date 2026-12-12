import { useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

import {
  advanceNavigationStack,
  createNavigationStack,
  type NavDirection,
  type NavigationStack,
} from "@/animations/transitions/navigationStack";

const STORAGE_KEY = "fsociety.navigation-stack.v1";

function readStack(pathname: string): NavigationStack {
  if (typeof window === "undefined") return createNavigationStack(pathname);
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return createNavigationStack(pathname);
    const parsed = JSON.parse(raw) as Partial<NavigationStack>;
    if (
      Array.isArray(parsed.entries) &&
      parsed.entries.every((entry) => typeof entry === "string") &&
      typeof parsed.index === "number" &&
      parsed.index >= 0 &&
      parsed.index < parsed.entries.length
    ) {
      return { entries: parsed.entries, index: parsed.index };
    }
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return createNavigationStack(pathname);
}

function writeStack(stack: NavigationStack) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stack));
  } catch {
    // Non-critical: direction falls back to 0 on the next navigation.
  }
}

/**
 * Returns the direction of the navigation that produced the current location.
 *
 * The direction is resolved during render (not in an effect) so the entering
 * page receives the correct initial offset on its very first frame. The work is
 * guarded by location key, which makes it idempotent across StrictMode's
 * double render.
 */
export function useNavigationDirection(): NavDirection {
  const location = useLocation();
  const navigationType = useNavigationType();
  const stackRef = useRef<NavigationStack | null>(null);
  const keyRef = useRef<string | null>(null);
  const directionRef = useRef<NavDirection>(0);

  if (stackRef.current === null) {
    stackRef.current = readStack(location.pathname);
    keyRef.current = location.key;
  }

  if (keyRef.current !== location.key) {
    keyRef.current = location.key;
    const next = advanceNavigationStack(stackRef.current, location.pathname, navigationType);
    stackRef.current = next.stack;
    directionRef.current = next.direction;
    writeStack(next.stack);
  }

  return directionRef.current;
}
