import { useEffect, useRef, useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

type ExpandingButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: ReactNode;
  label: string;
  expandedLabel?: string;
};

/**
 * Compact icon button that reveals its label on hover, keyboard focus, or brief
 * touch activation. The label is visual only; the accessible name always comes
 * from `label`.
 */
export function ExpandingButton({
  icon,
  label,
  expandedLabel,
  className,
  onPointerUp,
  ...rest
}: ExpandingButtonProps) {
  const [touchExpanded, setTouchExpanded] = useState(false);
  const timerRef = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType && event.pointerType !== "mouse" && !reduceMotion) {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      setTouchExpanded(true);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setTouchExpanded(false);
      }, 1250);
    }
    onPointerUp?.(event);
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onPointerUp={handlePointerUp}
      className={cn(
        "group/expanding inline-flex min-h-12 items-center justify-center rounded-full px-3 transition-colors",
        className,
      )}
      {...rest}
    >
      <span className="grid shrink-0 place-items-center">{icon}</span>
      <span
        aria-hidden="true"
        className={cn(
          "overflow-hidden whitespace-nowrap text-xs font-medium transition-[max-width,opacity,margin] duration-300 ease-out group-hover/expanding:ml-2 group-hover/expanding:max-w-32 group-hover/expanding:opacity-100 group-focus-visible/expanding:ml-2 group-focus-visible/expanding:max-w-32 group-focus-visible/expanding:opacity-100",
          touchExpanded ? "ml-2 max-w-32 opacity-100" : "max-w-0 opacity-0",
        )}
      >
        {expandedLabel ?? label}
      </span>
    </button>
  );
}
