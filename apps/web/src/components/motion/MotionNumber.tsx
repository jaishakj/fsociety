import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "./motionTokens";

export type MotionNumberVariant =
  | "count-up"
  | "odometer"
  | "digit-roll"
  | "flip"
  | "pop"
  | "stagger"
  | "scramble"
  | "delta"
  | "stepper"
  | "badge"
  | "scoreboard";

interface MotionNumberProps {
  value: number | string;
  variant?: MotionNumberVariant;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
  /** Direction hint for stepper / digit-roll (+1 up, -1 down) */
  direction?: 1 | -1;
  /** Optional starting floor for count-up (never starts below 0) */
  floor?: number;
  /** Format using Indian digit grouping */
  grouping?: boolean;
}

const SCRAMBLE_DIGITS = "0123456789";

function formatDisplay(
  value: number | string,
  decimals: number,
  grouping: boolean,
): string {
  if (typeof value === "string") return value;
  if (!Number.isFinite(value)) return "0";
  if (grouping && decimals === 0) {
    return Math.round(value).toLocaleString("en-IN");
  }
  return value.toFixed(decimals);
}

/**
 * Reusable specimen-style animated number component.
 * - Always renders the true final value cleanly for screen readers.
 * - Decorative rolling strips are aria-hidden.
 * - Honours prefers-reduced-motion with instant final values.
 * - Scroll triggers run once via IntersectionObserver.
 * - Money values should use digit-roll / static only — NEVER scramble.
 */
export function MotionNumber({
  value,
  variant = "digit-roll",
  prefix = "",
  suffix = "",
  decimals = 0,
  className = "",
  direction = 1,
  floor,
  grouping = true,
}: MotionNumberProps) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const targetText = useMemo(
    () => formatDisplay(value, decimals, grouping),
    [decimals, grouping, value],
  );
  const fullText = `${prefix}${targetText}${suffix}`;

  // Count-up (for non-money decorative stats & Reality XP)
  const [countDisplay, setCountDisplay] = useState<string>(targetText);
  useEffect(() => {
    if (variant !== "count-up" || typeof value !== "number") return;
    if (reduceMotion) {
      setCountDisplay(targetText);
      return;
    }
    if (!inView) return;
        const startVal =
          floor != null
            ? floor
            : value > 20
              ? Math.max(0, Math.floor(value * 0.92))
              : Math.max(0, Math.floor(value - 2));
        const startTime = performance.now();
        const durationMs = 480;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = startVal + (value - startVal) * eased;
      setCountDisplay(formatDisplay(current, decimals, grouping));
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setCountDisplay(targetText);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [decimals, floor, grouping, inView, reduceMotion, targetText, value, variant]);

  // Scramble (strictly for decorative stats / Reality — never prices or totals)
  const [scrambleText, setScrambleText] = useState<string>(targetText);
  useEffect(() => {
    if (variant !== "scramble") return;
    if (reduceMotion || !inView) {
      setScrambleText(targetText);
      return;
    }
    let frame = 0;
    const maxFrames = 14;
    const id = window.setInterval(() => {
      frame += 1;
      if (frame >= maxFrames) {
        setScrambleText(targetText);
        window.clearInterval(id);
        return;
      }
      const next = targetText
        .split("")
        .map((ch, idx) => {
          if (!/[0-9]/.test(ch)) return ch;
          if (idx / targetText.length < frame / maxFrames) return ch;
          return SCRAMBLE_DIGITS[(frame * 3 + idx * 7) % 10];
        })
        .join("");
      setScrambleText(next);
    }, 36);
    return () => window.clearInterval(id);
  }, [inView, reduceMotion, targetText, variant]);

  if (reduceMotion) {
    return (
      <span ref={ref} className={`tabular-nums ${className}`}>
        {fullText}
      </span>
    );
  }

  if (variant === "count-up") {
    return (
      <span ref={ref} className={`tabular-nums ${className}`}>
        <span className="sr-only">{fullText}</span>
        <span aria-hidden="true">
          {prefix}
          {inView ? countDisplay : targetText}
          {suffix}
        </span>
      </span>
    );
  }

  if (variant === "scramble") {
    return (
      <span ref={ref} className={`tabular-nums ${className}`}>
        <span className="sr-only">{fullText}</span>
        <span aria-hidden="true">
          {prefix}
          {scrambleText}
          {suffix}
        </span>
      </span>
    );
  }

  if (variant === "pop" || variant === "badge" || variant === "delta") {
    return (
      <motion.span
        ref={ref}
        key={fullText}
        initial={{ scale: variant === "delta" ? 0.9 : 0.78, opacity: 0.4, y: variant === "delta" ? 4 : 0 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={MOTION_SPRING.pop}
        className={`inline-block tabular-nums ${className}`}
      >
        {fullText}
      </motion.span>
    );
  }

  if (variant === "stagger" || variant === "scoreboard") {
    const chars = targetText.split("");
    return (
      <span ref={ref} className={`inline-flex items-baseline tabular-nums ${className}`}>
        <span className="sr-only">{fullText}</span>
        <span aria-hidden="true" className="inline-flex items-baseline">
          {prefix}
          {chars.map((ch, idx) => (
            <motion.span
              key={`${idx}-${ch}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: MOTION_DURATION.micro,
                delay: idx * 0.028,
                ease: MOTION_EASE.outCubic,
              }}
              className={
                variant === "scoreboard"
                  ? "mx-[1px] inline-flex min-w-[0.95em] justify-center rounded-[4px] border border-[var(--line)] bg-[var(--paper-sunk)] px-1 py-0.5"
                  : "inline-block"
              }
            >
              {ch}
            </motion.span>
          ))}
          {suffix}
        </span>
      </span>
    );
  }

  if (variant === "flip") {
    return (
      <span ref={ref} className={`relative inline-block overflow-hidden tabular-nums ${className}`} style={{ perspective: "240px" }}>
        <span className="sr-only">{fullText}</span>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={fullText}
            aria-hidden="true"
            initial={{ opacity: 0, rotateX: -70, y: -4 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: 70, y: 4 }}
            transition={{ duration: MOTION_DURATION.micro * 1.4, ease: MOTION_EASE.outCubic }}
            className="inline-block"
          >
            {fullText}
          </motion.span>
        </AnimatePresence>
      </span>
    );
  }

  // odometer / digit-roll / stepper — clipped fixed-height directional roll between true values
  return (
    <span ref={ref} className={`relative inline-block overflow-hidden align-bottom tabular-nums ${className}`}>
      <span className="sr-only">{fullText}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={fullText}
          aria-hidden="true"
          initial={{ y: direction > 0 ? "65%" : "-65%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: direction > 0 ? "-65%" : "65%", opacity: 0 }}
          transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.moneyRoll }}
          className="inline-block"
        >
          {fullText}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Progress variant — orange scaleX fill bar on paper-sunk track. */
export function MotionProgress({
  progress,
  className = "",
  label,
  tone = "orange",
}: {
  progress: number;
  className?: string;
  label?: string;
  tone?: "orange" | "ink";
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const reduceMotion = useReducedMotion();
  return (
    <div
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? Math.round(clamped * 100) : undefined}
      className={`h-1.5 w-full overflow-hidden rounded-full bg-[var(--paper-sunk)] ${className}`}
    >
      <motion.div
        initial={false}
        animate={{ scaleX: clamped }}
        transition={reduceMotion ? { duration: 0.01 } : { duration: MOTION_DURATION.standard, ease: MOTION_EASE.outCubic }}
        className={`h-full origin-left rounded-full ${
          tone === "orange" ? "bg-[var(--orange)]" : "bg-[var(--ink)]"
        }`}
      />
    </div>
  );
}

/** Ring variant — circular orange progress ring with centered tabular percentage. */
export function MotionRing({
  progress,
  size = 56,
  stroke = 4,
  label,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const reduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, progress));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--orange)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={false}
          animate={{ strokeDashoffset: circ * (1 - clamped) }}
          transition={reduceMotion ? { duration: 0.01 } : { duration: MOTION_DURATION.expressive, ease: MOTION_EASE.outCubic }}
        />
      </svg>
      <span className="absolute font-mono text-[11px] font-semibold tabular-nums text-[var(--fg)]">
        {label ?? `${Math.round(clamped * 100)}%`}
      </span>
    </div>
  );
}

/** Tally variant — crisp vertical tally marks for real stock/week indicators. */
export function MotionTally({
  filled,
  total = 7,
  tone = "orange",
  label,
}: {
  filled: number;
  total?: number;
  tone?: "orange" | "ink";
  label?: string;
}) {
  const count = Math.max(0, Math.min(total, Math.round(filled)));
  return (
    <span className="inline-flex items-center gap-1" aria-label={label}>
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`h-3 w-[3px] rounded-full transition-colors ${
            idx < count
              ? tone === "orange"
                ? "bg-[var(--orange)]"
                : "bg-[var(--ink)]"
              : "bg-[var(--line)]"
          }`}
        />
      ))}
    </span>
  );
}
