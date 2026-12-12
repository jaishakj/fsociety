import { motion } from "motion/react";
import { Heart } from "lucide-react";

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
  return (
    <motion.span
      className="grid place-items-center"
      initial={false}
      animate={reduceMotion ? undefined : { scale: active ? [1, 1.28, 1] : 1 }}
      transition={reduceMotion ? undefined : pressTransition}
    >
      <Heart
        size={size}
        className={cn(
          "transition-colors",
          active
            ? "fill-[var(--color-signal)] text-[var(--color-signal)]"
            : "text-current",
          className,
        )}
      />
    </motion.span>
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
