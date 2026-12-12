import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

import { pageTransition } from "@/animations/presets";
import { useNavigationDirection } from "@/animations/transitions/useDirectionalNavigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const PAGE_OFFSET = 32;

/**
 * Direction-aware page entrance. Forward navigation enters from the right,
 * back navigation from the left. Only the entering page animates, which keeps
 * rapid navigation conflict-free and avoids overlapping exiting pages.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  const direction = useNavigationDirection();
  const reduceMotion = useReducedMotion();
  const shouldAnimate = direction !== 0 || !reduceMotion;

  return (
    <motion.div
      key={location.pathname}
      initial={
        shouldAnimate
          ? reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, x: direction === 0 ? 0 : direction * PAGE_OFFSET }
          : false
      }
      animate={{ opacity: 1, x: 0 }}
      transition={reduceMotion ? { duration: 0.12 } : pageTransition}
    >
      {children}
    </motion.div>
  );
}
