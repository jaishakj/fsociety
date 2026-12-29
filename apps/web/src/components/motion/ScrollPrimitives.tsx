import { motion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { MOTION_EASE } from "./motionTokens";

/**
 * Scroll-reveal primitives designed around three strict rules:
 * 1. Content is readable even before/without scroll animation (never stuck at opacity 0).
 * 2. Transform, opacity, and clip-path only — zero layout shift.
 * 3. Plays once per element (viewport once: true, amount: "some") and respects reduced motion.
 */
export function RevealHeading({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { y: 14, opacity: 0.25 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.44, delay: Math.min(delay, 0.24), ease: MOTION_EASE.outCubic }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealBlock({
  children,
  className = "",
  delay = 0,
  y = 14,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { y, opacity: 0.2 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.42, delay: Math.min(delay, 0.36), ease: MOTION_EASE.outCubic }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Fixed-aspect media reveal: smooth clip-path wipe + scale 1.06 → 1 on enter. */
export function RevealMedia({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : { clipPath: "inset(6% 0% 0% 0%)", scale: 1.05 }
      }
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.56, delay: Math.min(delay, 0.32), ease: MOTION_EASE.outCubic }
      }
      className={`overflow-hidden ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle vertical scroll parallax (20–50px travel max).
 * - Uses Framer Motion useScroll + useTransform (passive, rAF-driven, transform only).
 * - Halves travel on touch/coarse viewports, completely disabled under reduced motion.
 */
export function ScrollParallax({
  children,
  offset = 32,
  className = "",
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const coarse = useCoarsePointer();
  const effectiveOffset = reduceMotion ? 0 : coarse ? Math.round(offset * 0.45) : offset;

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-effectiveOffset, effectiveOffset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={reduceMotion ? undefined : { y }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

/** Animated specimen rule that draws left-to-right once as it scrolls into view. */
export function SpecimenRule({
  className = "",
  accent = false,
}: {
  className?: string;
  accent?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      initial={reduceMotion ? false : { scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.52, ease: MOTION_EASE.outCubic }
      }
      className={`h-[1px] w-full origin-left ${
        accent ? "bg-[#FF4D14]" : "bg-[var(--fg-line)]"
      } ${className}`}
    />
  );
}
