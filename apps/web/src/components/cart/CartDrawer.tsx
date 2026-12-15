import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bookmark, ShoppingBag, Truck, X } from "lucide-react";
import { Link } from "react-router-dom";

import { layoutTransition } from "@/animations/presets";
import { AnimatedNumber } from "@/components/feedback/AnimatedNumber";
import { PlusMinusIcon } from "@/components/shared/MorphIcons";
import { Button } from "@/components/ui/Button";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import {
  calculateShippingFee,
  FREE_SHIPPING_THRESHOLD_INR,
} from "@/lib/pincodeServiceability";
import { productUsesApparelSizes } from "@/lib/productSizing";
import { useCartStore } from "@/stores/cartStore";

export function CartDrawer() {
  const items = useCartStore((state) => state.items);
  const savedForLater = useCartStore((state) => state.savedForLater);
  const isOpen = useCartStore((state) => state.isOpen);
  const close = useCartStore((state) => state.close);
  const reduceMotion = useReducedMotion();
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const saveForLater = useCartStore((state) => state.saveForLater);
  const moveToBag = useCartStore((state) => state.moveToBag);
  const removeSavedForLater = useCartStore((state) => state.removeSavedForLater);
  const requestCartItemSize = useCartStore((state) => state.requestCartItemSize);
  const totalPrice = useCartStore((state) => state.totalPrice());
  const hasMissingSizes = items.some((item) =>
    productUsesApparelSizes(item.categorySlug, item.categoryName, item.name) && !item.size,
  );

  const shippingFee = calculateShippingFee(totalPrice);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - totalPrice);
  const freeShippingProgress = Math.min(1, totalPrice / FREE_SHIPPING_THRESHOLD_INR);

  const dialogRef = useDialogFocusRestore<HTMLElement>(isOpen);

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="cart-backdrop"
          className="fixed inset-0 z-[997] bg-black/60"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduceMotion ? { duration: 0.12 } : undefined}
          onClick={close}
        />
      ) : null}
      {isOpen ? (
        <motion.aside
          key="cart-drawer"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bag-title"
          onKeyDown={(event) => handleDialogKeyDown(event, close)}
          className="fixed inset-y-0 right-0 z-[998] flex w-full max-w-sm flex-col overflow-y-auto border-l border-white/10 bg-[var(--color-panel)] p-6"
          initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
          animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
          transition={reduceMotion ? { duration: 0.12 } : { type: "spring", bounce: 0, duration: 0.35 }}
        >
          <div className="flex items-center justify-between">
            <h2 id="bag-title" className="font-display text-xl text-[var(--color-paper)]">Your bag</h2>
            <button
              data-cursor
              onClick={close}
              aria-label="Close bag"
              className="flex min-h-12 min-w-12 items-center justify-center rounded-full hover:bg-white/5"
            >
              <X size={18} />
            </button>
          </div>

          {items.length > 0 ? (
            <div className="mt-4 rounded-2xl border border-white/10 bg-[var(--color-void)] p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--color-paper)]">
                  <Truck size={13} className="text-[var(--color-signal)]" aria-hidden="true" />
                  {remainingForFreeShipping <= 0 ? (
                    "Free shipping unlocked"
                  ) : (
                    <>
                      Add{" "}
                      <AnimatedNumber value={remainingForFreeShipping} decimals={0} prefix="INR " />{" "}
                      more for free shipping
                    </>
                  )}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <motion.div
                  className="h-full origin-left rounded-full bg-[var(--color-signal)]"
                  initial={false}
                  animate={{ scaleX: freeShippingProgress }}
                  transition={reduceMotion ? { duration: 0.01 } : layoutTransition}
                />
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex-1">
            <AnimatePresence>
              {items.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={reduceMotion ? { duration: 0.12 } : { duration: 0.3, delay: 0.16 }}
                  className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-white/10 px-6 py-12 text-center"
                >
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white/5 text-[var(--color-steel)]">
                    <ShoppingBag size={22} aria-hidden="true" />
                  </span>
                  <p className="text-sm text-[var(--color-steel)]">Your bag is empty.</p>
                  <Link to="/shop" onClick={close} data-cursor className="text-sm text-[var(--color-signal)] underline underline-offset-4">
                    Find something to wear
                  </Link>
                </motion.div>
              ) : null}
            </AnimatePresence>
            <motion.ul layout={!reduceMotion} className="space-y-4">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.li
                    key={item.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? false : { opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.97 }}
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    className="flex gap-4"
                  >
                    {item.image ? (
                      <img src={item.image} alt={item.name} width={64} height={80} className="h-20 w-16 rounded-lg object-cover" />
                    ) : (
                      <div className="h-20 w-16 rounded-lg bg-black/40" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[var(--color-paper)]">{item.name}</p>
                      <p className="font-mono mt-1 text-xs text-[var(--color-signal)]">
                        {item.currency} {item.price}
                      </p>
                      {productUsesApparelSizes(item.categorySlug, item.categoryName, item.name) ? (
                        item.size ? (
                          <p className="mt-1 text-xs text-[var(--color-steel)]">Size {item.size}</p>
                        ) : (
                          <button
                            type="button"
                            data-cursor
                            onClick={() => requestCartItemSize(item.id)}
                            className="mt-1 rounded text-left text-xs text-[var(--color-signal)] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
                          >
                            Choose size
                          </button>
                        )
                      ) : null}
                      <div className="mt-2 flex items-center gap-1">
                        <button
                          data-cursor
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="grid min-h-10 min-w-9 place-items-center rounded-full border border-white/10 text-[var(--color-steel)] transition-colors hover:bg-white/5"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <PlusMinusIcon minus size={12} />
                        </button>
                        <motion.span
                          key={item.quantity}
                          initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.9 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={reduceMotion ? { duration: 0.01 } : { type: "spring", stiffness: 520, damping: 30 }}
                          className="font-mono w-5 text-center text-xs text-[var(--color-paper)]"
                        >
                          {item.quantity}
                        </motion.span>
                        <button
                          data-cursor
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="grid min-h-10 min-w-9 place-items-center rounded-full border border-white/10 text-[var(--color-steel)] transition-colors hover:bg-white/5"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <PlusMinusIcon size={12} />
                        </button>
                        <button
                          type="button"
                          data-cursor
                          onClick={() => saveForLater(item.id)}
                          aria-label={`Save ${item.name} for later`}
                          title="Save for later"
                          className="ml-1 inline-flex min-h-10 items-center gap-1 rounded-full px-2.5 text-[11px] text-[var(--color-steel)] transition-colors hover:bg-white/5 hover:text-[var(--color-paper)]"
                        >
                          <Bookmark size={12} aria-hidden="true" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                    <button
                      data-cursor
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name} from bag`}
                      className="grid min-h-11 min-w-11 place-items-center rounded-full text-[var(--color-steel)] transition-colors hover:bg-white/5 hover:text-[var(--color-signal)]"
                    >
                      <X size={14} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>

            {savedForLater.length > 0 ? (
              <div className="mt-8 border-t border-white/10 pt-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-steel)]">
                  Saved for later ({savedForLater.length})
                </p>
                <ul className="mt-3 space-y-3">
                  {savedForLater.map((saved) => (
                    <li key={saved.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[var(--color-void)] p-2.5">
                      {saved.image ? (
                        <img src={saved.image} alt={saved.name} width={44} height={56} className="h-14 w-11 rounded-lg object-cover" />
                      ) : (
                        <div className="h-14 w-11 rounded-lg bg-black/40" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-[var(--color-paper)]">{saved.name}</p>
                        <p className="font-mono text-[11px] text-[var(--color-steel)]">
                          {saved.currency} {saved.price} {saved.size ? `· ${saved.size}` : ""}
                        </p>
                        <button
                          type="button"
                          data-cursor
                          onClick={() => moveToBag(saved.id)}
                          className="mt-1 text-[11px] text-[var(--color-signal)] underline underline-offset-2"
                        >
                          Move to bag
                        </button>
                      </div>
                      <button
                        type="button"
                        data-cursor
                        aria-label={`Remove saved ${saved.name}`}
                        onClick={() => removeSavedForLater(saved.id)}
                        className="grid min-h-9 min-w-9 place-items-center rounded-full text-[var(--color-steel)] hover:text-[var(--color-signal)]"
                      >
                        <X size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {items.length > 0 ? (
            <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between text-xs text-[var(--color-steel)]">
                <span>Subtotal</span>
                <AnimatedNumber value={totalPrice} decimals={2} prefix="INR " />
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--color-steel)]">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? "Free" : `INR ${shippingFee.toFixed(2)}`}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2 text-sm text-[var(--color-paper)]">
                <span>Estimated total</span>
                <AnimatedNumber value={totalPrice + shippingFee} decimals={2} prefix="INR " />
              </div>
              <Link
                to="/checkout"
                data-cursor
                onClick={(event) => {
                  if (hasMissingSizes) {
                    event.preventDefault();
                    const firstMissing = items.find((item) =>
                      productUsesApparelSizes(item.categorySlug, item.categoryName, item.name) && !item.size,
                    );
                    if (firstMissing) requestCartItemSize(firstMissing.id);
                    return;
                  }
                  close();
                }}
                className="mt-3 block"
              >
                <Button variant="primary" className="w-full">
                  Checkout
                </Button>
              </Link>
            </div>
          ) : null}
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
