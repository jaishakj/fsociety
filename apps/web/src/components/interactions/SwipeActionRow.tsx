import type { ReactNode } from "react";

import { useSwipeActions } from "@/hooks/useSwipeActions";
import { cn } from "@/lib/utils";

export type SwipeAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  destructive?: boolean;
  onSelect: () => void;
};

/**
 * Touch-only swipe row. The visible action buttons stay in the tab order; when
 * focused on a keyboard they open the row, so gestures are never the only way
 * to reach an action.
 */
export function SwipeActionRow({
  children,
  actions,
  actionWidth = 92,
  className,
  contentClassName,
  label = "Item actions",
}: {
  children: ReactNode;
  actions: SwipeAction[];
  actionWidth?: number;
  className?: string;
  contentClassName?: string;
  label?: string;
}) {
  const { contentRef, openActions, closeActions, handlers } = useSwipeActions({ actionWidth });

  return (
    <div
      className={cn("relative overflow-hidden rounded-3xl", className)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          closeActions();
        }
      }}
    >
      <div
        role="group"
        aria-label={label}
        className="absolute inset-y-0 right-0 flex items-stretch overflow-hidden rounded-r-3xl"
        style={{ width: actionWidth }}
      >
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            data-cursor
            onFocus={openActions}
            onClick={() => {
              closeActions();
              action.onSelect();
            }}
            className={cn(
              "flex min-h-12 w-full flex-col items-center justify-center gap-1 px-2 text-[10px] font-medium transition-colors",
              action.destructive
                ? "bg-[var(--color-signal)] text-[var(--color-void)] hover:brightness-110"
                : "bg-[var(--color-panel)] text-[var(--color-paper)] hover:bg-white/5",
            )}
          >
            {action.icon}
            <span>{action.label}</span>
          </button>
        ))}
      </div>

      <div
        ref={contentRef}
        {...handlers}
        style={{ touchAction: "pan-y" }}
        className={cn("relative h-full rounded-[inherit] bg-[var(--color-panel)]", contentClassName)}
      >
        {children}
      </div>
    </div>
  );
}
