import { motion } from "motion/react";

import { layoutTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export type AnimatedTab = {
  id: string;
  label: string;
};

/**
 * Tab-like pill group with a shared layout indicator. The indicator springs
 * between tabs of any width and stays in sync with the controlled value.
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
    <div role="group" aria-label={ariaLabel} className={cn("flex gap-2", className)}>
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
              "relative min-h-12 shrink-0 rounded-full border px-4 text-sm transition-colors",
              active
                ? "border-[var(--color-signal)] text-[var(--color-signal)]"
                : "border-white/10 text-[var(--color-steel)] hover:bg-white/5",
              itemClassName,
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full bg-[var(--color-signal)]/10"
                transition={reduceMotion ? { duration: 0 } : layoutTransition}
              />
            ) : null}
            <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
