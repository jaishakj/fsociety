import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bookmark, Tag, Truck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { layoutTransition } from "@/animations/presets";
import { SnowflakeIcon } from "@/components/christmas/ChristmasAssets";
import { Mascot } from "@/components/mascot/Mascot";
import { AnimatedNumber } from "@/components/feedback/AnimatedNumber";
import { PlusMinusIcon } from "@/components/shared/MorphIcons";
import { Button } from "@/components/ui/Button";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import { CHRISTMAS_OFFER, isChristmasActive } from "@/config/christmasTheme";
import { validatePromoApi } from "@/lib/ordersApi";
import { computeCheckoutTotals, formatINR, validatePromoLocally } from "@/lib/pricing";
import { productUsesApparelSizes } from "@/lib/productSizing";
import { useCartStore } from "@/stores/cartStore";

export function CartDrawer() {
  const items = useCartStore((state) => state.items);
  const savedForLater = useCartStore((state) => state.savedForLater);
  const promoCode = useCartStore((state) => state.promoCode);
  const promoRemovedNotice = useCartStore((state) => state.promoRemovedNotice);
  const setPromoCode = useCartStore((state) => state.setPromoCode);
  const clearPromoNotice = useCartStore((state) => state.clearPromoNotice);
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
  const location = useLocation();

  const [promoInput, setPromoInput] = useState("");
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [promoApplying, setPromoApplying] = useState(false);

  // Close drawer whenever route changes (ensures it never lingers over /checkout).
  useEffect(() => {
    close();
  }, [location.pathname, close]);

  const hasMissingSizes = items.some(
    (item) => productUsesApparelSizes(item.categorySlug, item.categoryName, item.name) && !item.size,
  );

  const totals = computeCheckoutTotals({
    subtotal: totalPrice,
    paymentMethod: "prepaid",
    promoCode,
  });

  const dialogRef = useDialogFocusRestore<HTMLElement>(isOpen);

  const handleApplyPromo = async (event: React.FormEvent) => {
    event.preventDefault();
    const candidate = promoInput.trim();
    if (!candidate) return;
    clearPromoNotice();
    setPromoApplying(true);
    try {
      const serverResult = await validatePromoApi(candidate, totalPrice, "prepaid");
      if (serverResult.valid && serverResult.code) {
        setPromoCode(serverResult.code);
        setPromoFeedback(serverResult.message);
        setPromoInput("");
      } else {
        setPromoCode(null);
        setPromoFeedback(serverResult.message);
      }
    } catch {
      const localCheck = validatePromoLocally(candidate, totalPrice);
      if (localCheck.valid && localCheck.code) {
        setPromoCode(localCheck.code);
        setPromoFeedback(localCheck.message);
        setPromoInput("");
      } else {
        setPromoCode(null);
        setPromoFeedback(localCheck.message);
      }
    } finally {
      setPromoApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="cart-backdrop"
          className="apple-glass-backdrop fixed inset-0 z-[997]"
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
          className="apple-glass-drawer fixed inset-y-0 right-0 z-[998] flex w-full max-w-sm flex-col overflow-y-auto p-6"
          initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
          animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
          transition={reduceMotion ? { duration: 0.12 } : { type: "spring", bounce: 0, duration: 0.25 }}
        >
          <div className="flex items-center justify-between">
            <h2 id="bag-title" className="font-display text-xl text-[var(--color-paper)]">
              Your bag
            </h2>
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
                  {totals.remainingForFreeShipping <= 0 ? (
                    "Free shipping unlocked"
                  ) : (
                    <>
                      Add{" "}
                      <AnimatedNumber value={totals.remainingForFreeShipping} decimals={0} prefix="₹" />{" "}
                      more for free shipping
                    </>
                  )}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <motion.div
                  className="h-full origin-left rounded-full bg-[var(--color-signal)]"
                  initial={false}
                  animate={{ scaleX: totals.freeShippingProgress }}
                  transition={reduceMotion ? { duration: 0.01 } : layoutTransition}
                />
              </div>
              {isChristmasActive() ? (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#D4A017]">
                  <SnowflakeIcon size={12} className="shrink-0" />
                  {promoCode ? (
                    <span>Christmas offer applied ({promoCode})</span>
                  ) : totalPrice < CHRISTMAS_OFFER.minOrderINR ? (
                    <span>
                      Add {formatINR(CHRISTMAS_OFFER.minOrderINR - totalPrice)} more to unlock Christmas ₹{CHRISTMAS_OFFER.discountINR} off
                    </span>
                  ) : (
                    <span>
                      Use code {CHRISTMAS_OFFER.code} for ₹{CHRISTMAS_OFFER.discountINR} off
                    </span>
                  )}
                </p>
              ) : null}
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
                  transition={reduceMotion ? { duration: 0.12 } : { duration: 0.24 }}
                  className="flex flex-col items-center justify-center gap-4 px-4 py-12 text-center"
                >
                  <Mascot
                    directions="/mascot-directions.webp"
                    reactions="/mascot-reactions.webp"
                    size={72}
                    label="FSOCIETY bag mascot"
                  />
                  <p className="text-sm text-[var(--color-paper)]">Your bag is empty.</p>
                  <Link
                    to="/shop"
                    onClick={close}
                    className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--color-signal)] px-5 text-sm font-semibold text-white transition-all hover:brightness-110"
                  >
                    Shop the drop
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
                      <img
                        src={item.image}
                        alt={item.name}
                        width={64}
                        height={80}
                        className="h-20 w-16 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="h-20 w-16 rounded-lg bg-black/40" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[var(--color-paper)]">{item.name}</p>
                      <p className="font-mono mt-1 text-xs text-[var(--color-signal)]">
                        {formatINR(item.price)}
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
                          transition={
                            reduceMotion ? { duration: 0.01 } : { type: "spring", stiffness: 520, damping: 30 }
                          }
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
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--color-steel)]">
                  Saved for later ({savedForLater.length})
                </p>
                <ul className="mt-3 space-y-3">
                  {savedForLater.map((saved) => (
                    <li
                      key={saved.id}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[var(--color-void)] p-2.5"
                    >
                      {saved.image ? (
                        <img
                          src={saved.image}
                          alt={saved.name}
                          width={44}
                          height={56}
                          className="h-14 w-11 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-14 w-11 rounded-lg bg-black/40" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-[var(--color-paper)]">{saved.name}</p>
                        <p className="font-mono text-xs text-[var(--color-steel)]">
                          {formatINR(saved.price)} {saved.size ? `· ${saved.size}` : ""}
                        </p>
                        <button
                          type="button"
                          data-cursor
                          onClick={() => moveToBag(saved.id)}
                          className="mt-1 whitespace-nowrap text-xs text-[var(--color-signal)] underline underline-offset-2"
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
              {totals.appliedPromoCode ? (
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[var(--color-void)] px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--color-paper)]">
                    <Tag size={12} className="text-[var(--color-signal)]" aria-hidden="true" />
                    Code <strong className="font-mono">{totals.appliedPromoCode}</strong>
                  </span>
                  <button
                    type="button"
                    data-cursor
                    onClick={() => {
                      setPromoCode(null);
                      setPromoFeedback(null);
                    }}
                    className="whitespace-nowrap text-xs text-[var(--color-steel)] underline hover:text-[var(--color-paper)]"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="flex gap-2 pb-1">
                  <input
                    type="text"
                    aria-label="Promo code"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      setPromoFeedback(null);
                    }}
                    placeholder="Promo code"
                    className="min-h-10 flex-1 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-xs uppercase text-[var(--color-paper)] focus-visible:border-[var(--color-signal)]"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={promoApplying || !promoInput.trim()}
                    className="!min-h-10 !px-3 !py-1.5 text-xs"
                  >
                    {promoApplying ? "Checking…" : "Apply"}
                  </Button>
                </form>
              )}

              {promoRemovedNotice ? (
                <p className="text-xs text-[var(--color-signal)]">{promoRemovedNotice}</p>
              ) : promoFeedback ? (
                <p className="text-xs text-[var(--color-steel)]">{promoFeedback}</p>
              ) : null}

              <div className="flex items-center justify-between text-xs text-[var(--color-steel)]">
                <span>Subtotal</span>
                <AnimatedNumber value={totals.subtotal} decimals={0} prefix="₹" />
              </div>
              {totals.discount > 0 ? (
                <div className="flex items-center justify-between text-xs text-[var(--color-signal)]">
                  <span>Promo ({totals.appliedPromoCode})</span>
                  <span>−{formatINR(totals.discount)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between text-xs text-[var(--color-steel)]">
                <span>Shipping</span>
                <span>{totals.shippingFee === 0 ? "Free" : formatINR(totals.shippingFee)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2 text-sm text-[var(--color-paper)]">
                <span>Estimated total</span>
                <AnimatedNumber value={totals.grandTotal} decimals={0} prefix="₹" />
              </div>
              <Link
                to="/checkout"
                data-cursor
                onClick={(event) => {
                  if (hasMissingSizes) {
                    event.preventDefault();
                    const firstMissing = items.find(
                      (item) =>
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
              <Link
                to="/shop"
                onClick={close}
                data-cursor
                className="block pt-1 text-center text-xs text-[var(--color-steel)] underline underline-offset-4 hover:text-[var(--color-paper)]"
              >
                Continue shopping
              </Link>
            </div>
          ) : null}
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
