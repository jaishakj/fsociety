import { motion, useReducedMotion } from "motion/react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration"
>;

interface ButtonProps extends NativeButtonProps {
  children: ReactNode;
  variant?: "primary" | "outline" | "heat";
}

export function Button({ children, variant = "primary", className = "", ...rest }: ButtonProps) {
  const reduceMotion = useReducedMotion();
  const base =
    "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-[6px] px-5 py-2.5 text-sm font-semibold tracking-[-0.005em] transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40";
  const styles =
    variant === "heat"
      ? "border border-[var(--orange)] bg-[var(--orange)] text-[#F7F4EA] hover:border-[var(--orange-deep)] hover:bg-[var(--orange-deep)]"
      : variant === "primary"
        ? "border border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--ink-soft)]"
        : "border border-[var(--border-strong)] bg-transparent text-[var(--text)] hover:bg-[var(--surface-2)]";

  return (
    <motion.button
      data-cursor
      whileTap={reduceMotion ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.12 }}
      className={`${base} ${styles} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
