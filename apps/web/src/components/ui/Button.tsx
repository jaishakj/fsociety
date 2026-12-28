import { motion, useReducedMotion } from "motion/react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration"
>;

interface ButtonProps extends NativeButtonProps {
  children: ReactNode;
  variant?: "primary" | "outline" | "heat" | "inverse";
}

export function Button({ children, variant = "primary", className = "", ...rest }: ButtonProps) {
  const reduceMotion = useReducedMotion();
  const base =
    "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-[6px] px-5 py-2.5 text-sm font-semibold tracking-[-0.005em] transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40";
  // All combinations verified >= 4.5:1 WCAG AA:
  // - heat: #171512 ink on #FF4D14 orange = 5.49:1 [AA]
  // - primary: --inverse-text on --inverse-bg = 15.54:1 [AA]
  // - outline: --fg on transparent with --fg-line-strong border
  const styles =
    variant === "heat"
      ? "border border-[#FF4D14] bg-[#FF4D14] text-[#171512] hover:border-[#E03E09] hover:bg-[#E03E09]"
      : variant === "inverse"
        ? "border border-[#F0EDE1] bg-[#F0EDE1] text-[#171512] hover:bg-[#E7E1D2]"
        : variant === "primary"
          ? "border border-[var(--inverse-bg)] bg-[var(--inverse-bg)] text-[var(--inverse-text)] hover:opacity-90"
          : "border border-[var(--fg-line-strong)] bg-transparent text-[var(--fg)] hover:bg-[var(--surface-well)]";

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
