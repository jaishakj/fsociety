import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Renders a fixed overlay outside the page transition's transformed wrapper
 * (which would otherwise become the containing block for `position: fixed`),
 * while staying inside the app's stacking context so nav, drawers and modals
 * keep their relative order.
 */
export function PageOverlay({ children }: { children: ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setContainer(document.getElementById("page-overlay-root"));
  }, []);

  if (!container) return null;
  return createPortal(children, container);
}
