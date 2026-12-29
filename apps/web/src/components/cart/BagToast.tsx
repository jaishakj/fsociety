import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { enterTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCartStore } from "@/stores/cartStore";

/**
 * Lightweight confirmation toast triggered immediately whenever an item is added.
 * Offers one-tap "View bag" access with a shrinking orange hairline.
 */
export function BagToast() {
  const count = useCartStore((state) => state.totalCount());
  const isOpen = useCartStore((state) => state.isOpen);
  const openBag = useCartStore((state) => state.open);
  const lastItemName = useCartStore((state) => state.items[state.items.length - 1]?.name ?? "Item");
  const reduceMotion = useReducedMotion();

  const prevCountRef = useRef(count);
  const [visible, setVisible] = useState(false);
  const [toastKey, setToastKey] = useState(0);
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (count > prevCountRef.current && !isOpen) {
      setLabel(`Added ${lastItemName}`);
      setToastKey((k) => k + 1);
      setVisible(true);
    }
    prevCountRef.current = count;
  }, [count, isOpen, lastItemName]);

  useEffect(() => {
    if (!visible) return;
    const id = window.setTimeout(() => setVisible(false), 3800);
    return () => window.clearTimeout(id);
  }, [toastKey, visible]);

  useEffect(() => {
    if (isOpen && visible) setVisible(false);
  }, [isOpen, visible]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key={toastKey}
          role="status"
          aria-live="polite"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
          transition={reduceMotion ? { duration: 0.1 } : enterTransition}
          className="surface-ink fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[68] mx-auto flex max-w-sm items-center gap-3 overflow-hidden rounded-[6px] border border-[var(--ink-line)] px-4 py-3 text-xs text-[#F0EDE1] shadow-[var(--shadow-elevated)] sm:inset-x-auto sm:right-5 sm:mx-0"
        >
          <ShoppingBag size={14} className="shrink-0 text-[#FF4D14]" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
          <button
            type="button"
            onClick={() => {
              setVisible(false);
              openBag();
            }}
            className="shrink-0 rounded-[6px] bg-[#FF4D14] px-2.5 py-1 text-[11px] font-bold text-[#171512] transition-colors hover:bg-[#E03E09]"
          >
            View bag
          </button>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setVisible(false)}
            className="shrink-0 text-[#A79F8F] hover:text-[#F0EDE1]"
          >
            <X size={13} aria-hidden="true" />
          </button>
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 3.8, ease: "linear" }}
            className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#FF4D14]"
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
