import { motion } from "motion/react";

import { layoutTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export type AnimatedTab = {
  id: string;
  label: string;
  count?: number;
};

/**
 * Specimen-style tab chips with a crisp sliding ink indicator.
 * Always high-contrast on both Paper and Ink surface contexts.
 */
export function AnimatedTabList({
  tabs,
  value,
  onChange,
  ariaLabel,
  layoutId,
  className,
  itemClassName,
}: {
  tabs: AnimatedTab[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  layoutId: string;
  className?: string;
  itemClassName?: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div role="group" aria-label={ariaLabel} className={cn("flex flex-wrap gap-1.5", className)}>
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            data-cursor
            aria-pressed={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex h-9 shrink-0 items-center justify-center rounded-[6px] border px-3 text-xs font-medium transition-colors",
              active
                ? "border-[var(--inverse-bg)] text-[var(--inverse-text)]"
                : "border-[var(--fg-line)] bg-transparent text-[var(--fg-soft)] hover:border-[var(--fg-line-strong)] hover:text-[var(--fg)]",
              itemClassName,
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-[5px] bg-[var(--inverse-bg)]"
                transition={reduceMotion ? { duration: 0 } : layoutTransition}
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
              <span>{tab.label}</span>
              {typeof tab.count === "number" ? (
                <span
                  className={cn(
                    "inline-flex min-w-[18px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold leading-[16px] tabular-nums",
                    active
                      ? "bg-[#FF4D14] text-[#171512]"
                      : "bg-[var(--surface-well)] text-[var(--fg-muted)]",
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
