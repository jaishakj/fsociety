import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { easings } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

/**
 * Card that expands from its existing position. Uses height auto animation
 * inside a layout container so surrounding content moves naturally and the
 * card never jumps to a new location.
 */
export function ExpandingCard({
  title,
  subtitle,
  children,
  defaultOpen = false,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const reduceMotion = useReducedMotion();
  const contentId = useId();

  return (
    <motion.section
      layout={!reduceMotion}
      className={cn(
        "overflow-hidden rounded-3xl border border-white/10 bg-[var(--color-panel)]",
        className,
      )}
    >
      <button
        type="button"
        data-cursor
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
      >
        <span className="min-w-0">
          <span className="block font-display text-lg text-[var(--color-paper)]">{title}</span>
          {subtitle ? (
            <span className="mt-1 block text-sm text-[var(--color-steel)]">{subtitle}</span>
          ) : null}
        </span>
        <motion.span
          aria-hidden="true"
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduceMotion ? { duration: 0.01 } : { duration: 0.24, ease: easings.out }}
          className="shrink-0 text-[var(--color-steel)]"
        >
          <ChevronDown size={18} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={contentId}
            key="content"
            initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.3, ease: easings.out }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/10 px-5 py-4 text-sm text-[var(--color-steel)]">
              {children}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
}
