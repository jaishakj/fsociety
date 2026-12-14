import { motion } from "motion/react";
import { Check } from "lucide-react";

import { enterTransition, layoutTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export type ProgressStep = {
  id: string;
  label: string;
};

/**
 * Continuous step progress. Completed steps are connected by a line that draws
 * forward whenever the active step advances. Pass `completed` for flows where
 * steps can be completed out of order.
 */
export function ProgressSteps({
  steps,
  current,
  completed,
  label = "Progress",
  className,
}: {
  steps: ProgressStep[];
  current: number;
  completed?: string[];
  label?: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const isComplete = (index: number) =>
    completed ? completed.includes(steps[index].id) : index < current;

  return (
    <ol aria-label={label} className={cn("flex w-full items-start gap-2", className)}>
      {steps.map((step, index) => {
        const complete = isComplete(index);
        const active = index === current;
        const isLast = index === steps.length - 1;
        return (
          <li
            key={step.id}
            aria-current={active ? "step" : undefined}
            className={cn("flex min-w-0 items-center gap-2", !isLast && "flex-1")}
          >
            <span
              className={cn(
                "relative grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-medium transition-colors",
                complete
                  ? "border-[var(--color-signal)] bg-[var(--color-signal)] text-[var(--color-void)]"
                  : active
                    ? "border-[var(--color-signal)] text-[var(--color-signal)]"
                    : "border-white/15 text-[var(--color-steel)]",
              )}
            >
              <motion.span
                key={complete ? "done" : "number"}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={reduceMotion ? { duration: 0.01 } : enterTransition}
                className="grid place-items-center"
              >
                {complete ? <Check size={14} strokeWidth={2.5} aria-hidden="true" /> : index + 1}
              </motion.span>
            </span>
            <span
              className={cn(
                "truncate text-xs transition-colors sm:text-sm",
                active || complete ? "text-[var(--color-paper)]" : "text-[var(--color-steel)]",
              )}
            >
              {step.label}
            </span>
            {!isLast ? (
              <span className="relative mx-1 block h-px min-w-4 flex-1 overflow-hidden bg-white/10" aria-hidden="true">
                <motion.span
                  className="absolute inset-0 origin-left bg-[var(--color-signal)]"
                  initial={reduceMotion ? false : { scaleX: index === current - 1 && complete ? 0 : complete ? 1 : 0 }}
                  animate={{ scaleX: complete ? 1 : 0 }}
                  transition={reduceMotion ? { duration: 0.01 } : layoutTransition}
                />
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
