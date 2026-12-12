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
  duration = 6000,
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
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          transition={reduceMotion ? { duration: 0.12 } : enterTransition}
          className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[70] mx-auto flex w-auto max-w-sm items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-[var(--color-panel)] px-4 py-3 text-sm text-[var(--color-paper)] shadow-[0_18px_45px_rgba(0,0,0,0.42)] sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2"
        >
          <span className="min-w-0 flex-1">{message}</span>
          <button
            type="button"
            data-cursor
            onClick={onUndo}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-3 text-xs font-medium text-[var(--color-signal)] transition-colors hover:bg-white/5"
          >
            <Undo2 size={13} aria-hidden="true" />
            {undoLabel}
          </button>
          <motion.span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[var(--color-signal)]"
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
