import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

import { productSizesForCategory } from "@/lib/productSizing";
import { useCartStore } from "@/stores/cartStore";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";

export function SizeChoiceDialog() {
  const pending = useCartStore((state) => state.pendingSizeSelection);
  const chooseSize = useCartStore((state) => state.choosePendingSize);
  const close = useCartStore((state) => state.closeSizePrompt);
  const reduceMotion = useReducedMotion();
  const dialogRef = useDialogFocusRestore<HTMLElement>(Boolean(pending));
  const sizes = pending
    ? productSizesForCategory(
        pending.kind === "add" ? pending.product.category.slug : pending.categorySlug,
        pending.kind === "add" ? pending.product.category.name : pending.categoryName,
        pending.kind === "add" ? pending.product.name : pending.productName,
      )
    : [];

  return (
    <AnimatePresence>
      {pending ? (
        <motion.div
          key="size-backdrop"
          className="mono-backdrop fixed inset-0 z-[1100]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduceMotion ? { duration: 0.12 } : undefined}
          onClick={close}
          aria-hidden="true"
        />
      ) : null}
      {pending ? (
        <motion.div
          key="size-dialog-wrap"
          className="fixed inset-0 z-[1101] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0.12 } : undefined}
          >
            <motion.section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="size-dialog-title"
              onKeyDown={(event) => handleDialogKeyDown(event, close)}
              className="mono-surface-modal w-full max-w-md rounded-[4px] p-6 sm:p-8"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
              transition={reduceMotion ? { duration: 0.12 } : { type: "spring", bounce: 0, duration: 0.28 }}
            >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="size-dialog-title" className="font-display text-2xl font-semibold text-[var(--fg)]">
                  Choose your size
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--fg-muted)]">
                  Select a size for {pending.kind === "add" ? pending.product.name : pending.productName} to add it to your bag.
                </p>
              </div>
              <button
                type="button"
                data-cursor
                onClick={close}
                aria-label="Close size selection"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--fg-line)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)]"
              >
                <X size={16} />
              </button>
            </div>

            <div
              role="group"
              aria-label="Choose a clothing size"
              className={`mt-6 grid gap-2 ${sizes.length > 5 ? "grid-cols-6" : "grid-cols-5"}`}
            >
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  data-cursor
                  onClick={() => chooseSize(size)}
                  className="flex min-h-11 items-center justify-center rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-bg)] font-mono text-sm font-medium text-[var(--fg)] transition-colors hover:border-[var(--inverse-bg)] hover:bg-[var(--inverse-bg)] hover:text-[var(--inverse-text)]"
                >
                  {size}
                </button>
              ))}
            </div>

            <p className="mt-4 text-xs text-[var(--fg-muted)]">Your selection is saved with this bag item.</p>
            </motion.section>
          </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
