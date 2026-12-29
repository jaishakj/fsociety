import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

import { useNavigationDirection } from "@/animations/transitions/useDirectionalNavigation";
import { MOTION_EASE } from "@/components/motion/motionTokens";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const CALM_ROUTES = ["/checkout", "/sign-in", "/sign-up", "/forgot-password", "/reset-password", "/account", "/settings"];

/**
 * Calm, fast (<= 260ms) route transition:
 * - Money & form surfaces (/checkout, /account, auth) get a near-instant crossfade only.
 * - Editorial & catalog routes get a subtle directional rise/slide (never blocking clicks).
 * - Starts at opacity 0.35 so content is readable immediately even if interrupted.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  const direction = useNavigationDirection();
  const reduceMotion = useReducedMotion();
  const isCalm = CALM_ROUTES.some((prefix) => location.pathname.startsWith(prefix));

  if (reduceMotion) {
    return <div key={location.pathname}>{children}</div>;
  }

  return (
    <motion.div
      key={location.pathname}
      initial={
        isCalm
          ? { opacity: 0.6 }
          : { opacity: 0.35, y: 8, x: direction === 0 ? 0 : direction * 12 }
      }
      animate={{ opacity: 1, y: 0, x: 0 }}
      transition={{
        duration: isCalm ? 0.14 : 0.24,
        ease: MOTION_EASE.outCubic,
      }}
    >
      {children}
    </motion.div>
  );
}
