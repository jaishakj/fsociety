import { motion, AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Reality boundary curtain — strictly fires ONLY when crossing between
 * the Store and Reality (/reality <-> non-/reality routes).
 * - Never triggers on /product, /shop, bag, or /checkout navigation.
 * - Never triggers IntroShowreel.
 * - pointer-events: none ALWAYS + hard 620ms unmount guard so it can never trap interaction.
 * - Skipped entirely under prefers-reduced-motion.
 */
export function RealityCurtain() {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const prevPathRef = useRef<string>(pathname);
  const [curtain, setCurtain] = useState<{ id: number; label: "REALITY" | "FSOCIETY" } | null>(null);
  const idRef = useRef(0);

  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    if (prev === pathname || reduceMotion) return;

    const wasReality = prev.startsWith("/reality");
    const isReality = pathname.startsWith("/reality");
    if (wasReality === isReality) return;

    idRef.current += 1;
    const currentId = idRef.current;
    setCurtain({ id: currentId, label: isReality ? "REALITY" : "FSOCIETY" });

    // Hard safety guard guarantees curtain disappears even if animation stalls
    const timer = window.setTimeout(() => {
      setCurtain((curr) => (curr?.id === currentId ? null : curr));
    }, 600);
    return () => window.clearTimeout(timer);
  }, [pathname, reduceMotion]);

  if (reduceMotion) return null;

  return (
    <AnimatePresence>
      {curtain ? (
        <motion.div
          key={curtain.id}
          aria-hidden="true"
          initial={{ y: "100%" }}
          animate={{ y: ["100%", "0%", "0%", "-100%"] }}
          exit={{ opacity: 0 }}
          transition={{
            duration: 0.56,
            times: [0, 0.34, 0.54, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#171512]"
        >
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#FF4D14]" />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.28em] text-[#F0EDE1]">
            {curtain.label}
          </span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
