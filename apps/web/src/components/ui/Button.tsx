import { motion } from "motion/react";
import { useReducedMotion } from "motion/react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration"
>;

interface ButtonProps extends NativeButtonProps {
  children: ReactNode;
  variant?: "primary" | "outline";
}

export function Button({ children, variant = "primary", className = "", ...rest }: ButtonProps) {
  const reduceMotion = useReducedMotion();
  const base =
    "inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 text-sm font-semibold tracking-[-0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-[var(--color-signal)] text-[#fff8f6] shadow-[0_8px_24px_-8px_rgba(255,69,58,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-110"
      : "border border-white/20 bg-white/[0.06] text-[var(--color-paper)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md hover:border-white/30 hover:bg-white/[0.12]";

  return (
    <motion.button
      data-cursor
      whileTap={reduceMotion ? undefined : { scale: 0.98 }}
      whileHover={reduceMotion ? undefined : { scale: 1.01 }}
      transition={{ type: "spring", bounce: 0, duration: 0.3 }}
      className={`${base} ${styles} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
