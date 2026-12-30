import { motion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Scroll-reveal primitives tuned so motion is unmistakably visible at human scroll speed:
 * - Trigger: amount: 0.18 (18% visible in viewport — never 1px pre-trigger off-screen)
 * - Duration: 680ms section entrances / 720ms media wipes (600–800ms spec)
 * - Travel: translateY(28px -> 0) + opacity(0 -> 1)
 * - Stagger: 60ms per sibling, capped at 420ms so grids settle within 900ms
 * - Reduced motion: instant, complete, zero parallax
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
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={reduceMotion ? false : { y: "34%", opacity: 0 }}
        whileInView={{ y: "0%", opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : { duration: 0.7, delay: Math.min(delay, 0.24), ease: REVEAL_EASE }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Major colour-band boundary transition: rising clip-path wipe + gentle settle (Paper ↔ Ink). */
export function RevealBand({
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
      initial={reduceMotion ? false : { clipPath: "inset(9% 0% 0% 0%)", y: 28, opacity: 0.15 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", y: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.76, delay: Math.min(delay, 0.2), ease: REVEAL_EASE }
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
  y = 28,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { y, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.68, delay: Math.min(delay, 0.42), ease: REVEAL_EASE }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Fixed-aspect media reveal: unmistakable clip-path wipe + scale 1.06 -> 1 on enter. */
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
          : { clipPath: "inset(14% 0% 0% 0%)", scale: 1.06, opacity: 0 }
      }
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.72, delay: Math.min(delay, 0.42), ease: REVEAL_EASE }
      }
      className={`overflow-hidden ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** Subtle vertical scroll parallax (24–56px travel, halved on touch, off on reduced motion). */
export function ScrollParallax({
  children,
  offset = 34,
  className = "",
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const coarse = useCoarsePointer();
  const effectiveOffset = reduceMotion ? 0 : coarse ? Math.round(offset * 0.4) : offset;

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

/** Animated specimen rule that draws left-to-right visibly on scroll into view. */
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
      viewport={{ once: true, amount: 0.2 }}
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : { duration: 0.72, ease: REVEAL_EASE }
      }
      className={`h-[1px] w-full origin-left ${
        accent ? "bg-[#FF4D14]" : "bg-[var(--fg-line-strong)]"
      } ${className}`}
    />
  );
}
