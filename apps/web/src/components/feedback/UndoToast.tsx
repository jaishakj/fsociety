import { AnimatePresence, motion } from "motion/react";
import { Undo2 } from "lucide-react";
import { useEffect, useRef } from "react";

import { enterTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function UndoToast({
  open,
  message,
  onUndo,
  onDismiss,
  duration = 5000,
  undoLabel = "Undo",
}: {
  open: boolean;
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  duration?: number;
  undoLabel?: string;
}) {
  const reduceMotion = useReducedMotion();
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!open) return;
    const timeout = window.setTimeout(() => dismissRef.current(), duration);
    return () => window.clearTimeout(timeout);
  }, [duration, open]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="status"
          aria-live="polite"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
          transition={reduceMotion ? { duration: 0.1 } : enterTransition}
          className="surface-ink fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[70] mx-auto flex w-auto max-w-sm items-center gap-3 overflow-hidden rounded-[6px] border border-[var(--ink-line)] px-4 py-3 text-sm text-[#F0EDE1] shadow-[var(--shadow-elevated)] sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2"
        >
          <span className="min-w-0 flex-1">{message}</span>
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-[6px] bg-[#FF4D14] px-3 text-xs font-bold text-[#171512] transition-colors hover:bg-[#E03E09]"
          >
            <Undo2 size={13} aria-hidden="true" />
            {undoLabel}
          </button>
          <motion.span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#FF4D14]"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{
              duration: reduceMotion ? 0.01 : duration / 1000,
              ease: "linear",
            }}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
