export type NavDirection = -1 | 0 | 1;
export type NavigationTypeLike = "POP" | "PUSH" | "REPLACE";

export type NavigationStack = {
  entries: string[];
  index: number;
};

export function createNavigationStack(pathname: string): NavigationStack {
  return { entries: [pathname], index: 0 };
}

/**
 * Keeps a small session-scoped stack of visited paths so POP navigations can be
 * classified as back (left) or forward (right) without touching router state.
 */
export function advanceNavigationStack(
  stack: NavigationStack,
  pathname: string,
  navigationType: NavigationTypeLike,
): { stack: NavigationStack; direction: NavDirection } {
  if (navigationType === "REPLACE") {
    const entries = [...stack.entries];
    if (entries.length === 0) entries.push(pathname);
    else entries[stack.index] = pathname;
    return { stack: { entries, index: stack.index }, direction: 0 };
  }

  if (navigationType === "PUSH") {
    const entries = stack.entries.slice(0, stack.index + 1);
    if (entries[entries.length - 1] !== pathname) entries.push(pathname);
    return { stack: { entries, index: entries.length - 1 }, direction: 1 };
  }

  // POP: find the nearest matching entry on either side of the cursor. This
  // handles browser back/forward, including repeated visits to the same path.
  const { entries, index } = stack;
  let target = -1;
  for (let distance = 1; distance < entries.length; distance += 1) {
    const before = index - distance;
    const after = index + distance;
    if (before >= 0 && entries[before] === pathname) {
      target = before;
      break;
    }
    if (after < entries.length && entries[after] === pathname) {
      target = after;
      break;
    }
  }

  if (target >= 0) {
    return {
      stack: { entries, index: target },
      direction: target < index ? -1 : 1,
    };
  }

  // An unrecorded POP (for example after a reload) should not guess a
  // direction or corrupt the stack.
  return { stack, direction: 0 };
}
