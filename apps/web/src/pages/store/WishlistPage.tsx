import { AnimatePresence, motion } from "motion/react";
import { Heart, ShoppingBag } from "lucide-react";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import { enterTransition } from "@/animations/presets";
import { UndoToast } from "@/components/feedback/UndoToast";
import { SwipeActionRow } from "@/components/interactions/SwipeActionRow";
import { HeartActionIcon } from "@/components/shared/MorphIcons";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore, type WishlistItem } from "@/stores/wishlistStore";

type PendingRemoval = { item: WishlistItem; index: number };

export default function WishlistPage() {
  const items = useWishlistStore((state) => state.items);
  const remove = useWishlistStore((state) => state.remove);
  const restore = useWishlistStore((state) => state.restore);
  const addToCart = useCartStore((state) => state.addItem);
  const reduceMotion = useReducedMotion();
  const [pending, setPending] = useState<PendingRemoval | null>(null);

  const addItemToBag = useCallback(
    (item: WishlistItem) => {
      addToCart({
        id: item.id,
        name: item.name,
        price: item.price,
        currency: item.currency,
        images: item.image
          ? [{ id: item.id, url: item.image, alt: null, position: 0 }]
          : [],
        category: { slug: item.categorySlug ?? "unknown", name: item.categoryName ?? "" },
      });
    },
    [addToCart],
  );

  const removeWithUndo = useCallback(
    (item: WishlistItem, index: number) => {
      remove(item.id);
      setPending({ item, index });
    },
    [remove],
  );

  const undo = useCallback(() => {
    if (!pending) return;
    restore(pending.item, pending.index);
    setPending(null);
  }, [pending, restore]);

  const dismissUndo = useCallback(() => setPending(null), []);

  return (
    <div className="relative py-10 pb-24">
      <AmbientGlow />

      <h1 className="relative z-10 font-display text-4xl text-[var(--color-paper)]">Wishlist</h1>

      <div className="relative z-10 mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((item, index) => (
            <motion.div
              key={item.id}
              layout={!reduceMotion}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              transition={reduceMotion ? { duration: 0.12 } : enterTransition}
              className="min-w-0"
            >
              <SwipeActionRow
                label={`${item.name} actions`}
                actionWidth={104}
                className="rounded-3xl"
                actions={[
                  {
                    id: "bag",
                    label: "Bag",
                    icon: <ShoppingBag size={15} aria-hidden="true" />,
                    onSelect: () => addItemToBag(item),
                  },
                  {
                    id: "remove",
                    label: "Remove",
                    icon: <Heart size={15} aria-hidden="true" />,
                    destructive: true,
                    onSelect: () => removeWithUndo(item, index),
                  },
                ]}
              >
                <div className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-4">
                  <Link to={`/product/${item.slug}`} data-cursor className="block">
                    <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-black/40">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <h3 className="min-w-0 text-sm text-[var(--color-paper)]">{item.name}</h3>
                      <span className="font-mono shrink-0 rounded-full bg-black/30 px-2 py-1 text-xs text-[var(--color-signal)]">
                        {item.currency} {item.price}
                      </span>
                    </div>
                  </Link>
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="primary"
                      data-cursor
                      className="flex-1 !py-2 text-xs"
                      onClick={() => addItemToBag(item)}
                    >
                      Add to bag
                    </Button>
                    <button
                      type="button"
                      data-cursor
                      onClick={() => removeWithUndo(item, index)}
                      aria-label={`Remove ${item.name} from wishlist`}
                      className="grid min-h-12 min-w-12 place-items-center rounded-full border border-white/10 text-[var(--color-signal)] transition-colors hover:bg-white/5"
                    >
                      <HeartActionIcon active size={16} />
                    </button>
                  </div>
                </div>
              </SwipeActionRow>
            </motion.div>
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {items.length === 0 ? (
            <motion.div
              key="empty"
              className="col-span-full"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduceMotion ? { duration: 0.12 } : { ...enterTransition, delay: 0.18 }}
            >
              <StateMessage
                title="Your wishlist is empty"
                description="Tap the heart on any product to save it here."
                action={
                  <Link to="/shop" data-cursor className="text-[var(--color-signal)] underline">
                    Browse the shop
                  </Link>
                }
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <UndoToast
        open={Boolean(pending)}
        message={pending ? `Removed ${pending.item.name} from your wishlist.` : ""}
        onUndo={undo}
        onDismiss={dismissUndo}
      />
    </div>
  );
}
