import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

import { MOTION_EASE } from "@/components/motion/motionTokens";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const CALM_ROUTES = [
  "/checkout",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/account",
  "/settings",
];

/**
 * Calm fade-only route transition (normal route navigation NEVER slides horizontally):
 * - Money & form surfaces get a near-instant fade (140ms).
 * - Other routes get a short fade (220ms) while shared-element growing card handles
 *   ProductCard -> ProductPage media morphs and TopicDetailPage handles topic slides.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const isCalm = CALM_ROUTES.some((prefix) => location.pathname.startsWith(prefix));

  if (reduceMotion) {
    return <div key={location.pathname}>{children}</div>;
  }

  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: isCalm ? 0.72 : 0.45 }}
      animate={{ opacity: 1 }}
      transition={{
        duration: isCalm ? 0.14 : 0.22,
        ease: MOTION_EASE.outCubic,
      }}
    >
      {children}
    </motion.div>
  );
}
