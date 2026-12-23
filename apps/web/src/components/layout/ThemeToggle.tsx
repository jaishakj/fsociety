import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Moon, Sun } from "lucide-react";

import { durations } from "@/animations/presets";
import { useThemeReveal } from "@/hooks/useThemeReveal";

interface ThemeToggleProps {
  className?: string;
  iconSize?: number;
}

export function ThemeToggle({ className, iconSize = 16 }: ThemeToggleProps) {
  const { theme, revealTheme } = useThemeReveal();
  const reduceMotion = useReducedMotion();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} theme`;

  return (
    <button
      type="button"
      data-cursor
      aria-label={label}
      title={label}
      aria-pressed={theme === "light"}
      onClick={(event) => revealTheme(next, event)}
      className={
        className ??
        "relative flex min-h-12 min-w-10 items-center justify-center overflow-hidden rounded-full text-[var(--color-paper)] transition-colors hover:bg-white/5 sm:min-w-12"
      }
    >
      <span className="relative grid h-[18px] w-[18px] place-items-center" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: -70, scale: 0.65 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: 70, scale: 0.65 }}
            transition={{ duration: reduceMotion ? durations.instant : durations.fast }}
            className="absolute inset-0 grid place-items-center"
          >
            {theme === "dark" ? <Sun size={iconSize} /> : <Moon size={iconSize} />}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}
