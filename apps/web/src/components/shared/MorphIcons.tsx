import { motion } from "motion/react";

import { pressTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export function PlusMinusIcon({
  minus = false,
  size = 14,
  className,
}: {
  minus?: boolean;
  size?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <motion.line
        x1="12"
        y1="5"
        x2="12"
        y2="19"
        initial={false}
        animate={{ scaleY: minus ? 0 : 1, opacity: minus ? 0 : 1 }}
        transition={reduceMotion ? { duration: 0.01 } : pressTransition}
        style={{ transformOrigin: "12px 12px" }}
      />
    </svg>
  );
}

export function HeartActionIcon({
  active,
  size = 16,
  className,
}: {
  active: boolean;
  size?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0.01 } : pressTransition;
  const heartPath =
    "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";

  return (
    <motion.span
      className={cn("grid place-items-center", active ? "text-[var(--color-signal)]" : "text-current", className)}
      initial={false}
      animate={reduceMotion ? undefined : { scale: active ? [1, 1.24, 1] : 1 }}
      transition={transition}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <motion.path
          d={heartPath}
          fill="currentColor"
          stroke="none"
          initial={false}
          animate={{ scale: active ? 1 : 0, opacity: active ? 1 : 0 }}
          transition={transition}
          style={{ transformOrigin: "12px 12px" }}
        />
        <path d={heartPath} />
      </svg>
    </motion.span>
  );
}

export function PlayPauseIcon({
  playing = false,
  size = 16,
  className,
}: {
  playing?: boolean;
  size?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0.01 } : pressTransition;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <motion.polygon
        points="7,5 19,12 7,19"
        initial={false}
        animate={{ opacity: playing ? 0 : 1, scale: playing ? 0.5 : 1 }}
        transition={transition}
        style={{ transformOrigin: "12px 12px" }}
      />
      <motion.rect
        x="6.5"
        y="5"
        width="3.75"
        height="14"
        rx="1"
        initial={false}
        animate={{ opacity: playing ? 1 : 0, scaleY: playing ? 1 : 0.35 }}
        transition={transition}
        style={{ transformOrigin: "8.375px 12px" }}
      />
      <motion.rect
        x="13.75"
        y="5"
        width="3.75"
        height="14"
        rx="1"
        initial={false}
        animate={{ opacity: playing ? 1 : 0, scaleY: playing ? 1 : 0.35 }}
        transition={transition}
        style={{ transformOrigin: "15.625px 12px" }}
      />
    </svg>
  );
}

export function ExpandCollapseIcon({
  expanded = false,
  size = 18,
  className,
}: {
  expanded?: boolean;
  size?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0.01 } : pressTransition;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <motion.polyline
        points="6 9 12 15 18 9"
        initial={false}
        animate={{ rotate: expanded ? 180 : 0 }}
        transition={transition}
        style={{ transformOrigin: "12px 12px" }}
      />
    </svg>
  );
}

export function MenuIcon({
  open = false,
  size = 20,
  className,
}: {
  open?: boolean;
  size?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0.01 } : pressTransition;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <motion.line
        x1="4"
        y1="7"
        x2="20"
        y2="7"
        initial={false}
        animate={{ rotate: open ? 45 : 0, y: open ? 5 : 0 }}
        transition={transition}
        style={{ transformOrigin: "12px 12px" }}
      />
      <motion.line
        x1="4"
        y1="12"
        x2="20"
        y2="12"
        initial={false}
        animate={{ opacity: open ? 0 : 1, scaleX: open ? 0.2 : 1 }}
        transition={transition}
        style={{ transformOrigin: "12px 12px" }}
      />
      <motion.line
        x1="4"
        y1="17"
        x2="20"
        y2="17"
        initial={false}
        animate={{ rotate: open ? -45 : 0, y: open ? -5 : 0 }}
        transition={transition}
        style={{ transformOrigin: "12px 12px" }}
      />
    </svg>
  );
}
