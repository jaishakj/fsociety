import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

type ExpandingButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: ReactNode;
  label: string;
  expandedLabel?: string;
};

/**
 * Compact icon button that reveals its label on hover and focus. The label is
 * visual only; the accessible name always comes from `label`. Touch users get
 * the same expansion on focus after tapping, while the click action stays the
 * same.
 */
export function ExpandingButton({
  icon,
  label,
  expandedLabel,
  className,
  ...rest
}: ExpandingButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "group/expanding inline-flex min-h-12 items-center justify-center rounded-full px-3 transition-colors",
        className,
      )}
      {...rest}
    >
      <span className="grid shrink-0 place-items-center">{icon}</span>
      <span
        aria-hidden="true"
        className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium opacity-0 transition-[max-width,opacity,margin] duration-300 ease-out group-hover/expanding:ml-2 group-hover/expanding:max-w-32 group-hover/expanding:opacity-100 group-focus-visible/expanding:ml-2 group-focus-visible/expanding:max-w-32 group-focus-visible/expanding:opacity-100"
      >
        {expandedLabel ?? label}
      </span>
    </button>
  );
}
