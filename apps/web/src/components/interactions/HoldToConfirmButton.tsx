import type { ReactNode } from "react";

import { useHoldToConfirm } from "@/hooks/useHoldToConfirm";
import { cn } from "@/lib/utils";

/**
 * Press-and-hold confirmation for destructive or sensitive actions.
 *
 * Pointer and touch users must hold for `duration`. Keyboard and assistive
 * technology users get an equivalent activation through a normal button click
 * (click events with detail 0), and the instructions are announced through
 * `aria-describedby`.
 */
export function HoldToConfirmButton({
  children,
  onConfirm,
  duration = 1400,
  disabled = false,
  className,
  icon,
  holdLabel = "Hold to confirm",
}: {
  children: ReactNode;
  onConfirm: () => void;
  duration?: number;
  disabled?: boolean;
  className?: string;
  icon?: ReactNode;
  holdLabel?: string;
}) {
  const { progress, holding, start, cancel } = useHoldToConfirm({ duration, onConfirm, disabled });
  const instructionsId = "hold-confirm-instructions";

  return (
    <button
      type="button"
      data-cursor
      disabled={disabled}
      aria-describedby={instructionsId}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        // Keyboard and screen-reader activation arrives as a click with
        // detail 0. Real pointer clicks have a positive detail count and are
        // ignored unless the hold actually completed.
        if (event.detail === 0) onConfirm();
      }}
      style={{ touchAction: "none" }}
      className={cn(
        "relative inline-flex min-h-12 select-none items-center justify-center gap-2 overflow-hidden rounded-full border border-[var(--color-signal)]/50 px-6 text-sm font-medium text-[var(--color-paper)] transition-colors disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left bg-[var(--color-signal)]/20"
        style={{
          transform: `scaleX(${progress})`,
          transition: holding ? "none" : "transform 220ms var(--ease-out-soft)",
        }}
      />
      <span className="relative flex items-center gap-2">
        {icon}
        {children}
        <span className="sr-only">. {holdLabel} for {Math.round(duration / 1000)} seconds, or press Enter to confirm.</span>
      </span>
      <span id={instructionsId} className="sr-only">
        Press and hold for {Math.round(duration / 1000)} seconds to confirm. Keyboard users
        can activate this button normally.
      </span>
    </button>
  );
}
