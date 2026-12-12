import { useEffect, useState } from "react";

import { prefersCoarsePointer } from "@/animations/presets";

/**
 * True on touch-first devices. Used to keep desktop-only interactions
 * (magnetic movement, pointer spotlights) off touch hardware.
 */
export function useCoarsePointer() {
  const [coarse, setCoarse] = useState(prefersCoarsePointer);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(hover: none), (pointer: coarse)");
    const onChange = () => setCoarse(query.matches);
    onChange();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return coarse;
}
