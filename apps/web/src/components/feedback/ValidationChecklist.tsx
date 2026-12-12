import { motion } from "motion/react";
import { Check } from "lucide-react";

import { enterTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { ValidationRule } from "@/lib/passwordValidation";
import { cn } from "@/lib/utils";

export function ValidationChecklist({
  rules,
  className,
}: {
  rules: ValidationRule[];
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const metCount = rules.filter((rule) => rule.met).length;

  return (
    <div className={className}>
      <ul className="grid gap-1.5">
        {rules.map((rule) => (
          <li
            key={rule.id}
            aria-label={`${rule.label}: ${rule.met ? "met" : "not met"}`}
            className={cn(
              "flex items-center gap-2 text-xs transition-colors",
              rule.met ? "text-[var(--color-paper)]" : "text-[var(--color-steel)]",
            )}
          >
            <motion.span
              aria-hidden="true"
              className={cn(
                "grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                rule.met
                  ? "border-[var(--color-signal)] bg-[var(--color-signal)] text-[var(--color-void)]"
                  : "border-white/20 text-transparent",
              )}
              animate={reduceMotion ? undefined : { scale: rule.met ? [1, 1.18, 1] : 1 }}
              transition={reduceMotion ? undefined : enterTransition}
            >
              <Check size={10} strokeWidth={3} />
            </motion.span>
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        {metCount} of {rules.length} requirements met.
      </p>
    </div>
  );
}
