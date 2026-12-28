import { AnimatePresence, motion } from "motion/react";
import { Check, Heart, ShoppingBag } from "lucide-react";
import type { MouseEvent } from "react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { formatCategoryLabel } from "@/lib/categoryLabels";
import { formatINR } from "@/lib/pricing";
import { toCleanSlug } from "@/lib/slugs";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import type { Product } from "@/types/product";

export function ProductCard({
  product,
  priority = false,
  badge,
}: {
  product: Product;
  priority?: boolean;
  badge?: string;
}) {
  const isWishlisted = useWishlistStore((state) => state.has(product.id));
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const addItem = useCartStore((state) => state.addItem);
  const [quickAdded, setQuickAdded] = useState(false);
  const [likePulseKey, setLikePulseKey] = useState(0);

  function onWishlistClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!isWishlisted) setLikePulseKey((k) => k + 1);
    toggleWishlist(product);
  }

  function onQuickAdd(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) return;
    const addedDirectly = addItem(product, 1);
    if (addedDirectly) {
      setQuickAdded(true);
      window.setTimeout(() => setQuickAdded(false), 1500);
    }
  }

  const image = product.images[0]?.url;
  const productPath = `/product/${toCleanSlug(product.slug || product.name)}`;
  const isLowStock = product.stock > 0 && product.stock <= 4;

  return (
    <article className="product-card group relative flex min-w-0 flex-col rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-2.5 transition-colors duration-150 hover:border-[var(--fg-line-strong)] sm:p-3">
      <div className="relative aspect-[3/4] overflow-hidden rounded-[4px] bg-[var(--surface-well)]">
        <Link
          to={productPath}
          state={{ productPreview: product }}
          aria-label={`View ${product.name}`}
          className="block h-full w-full"
        >
          {image ? (
            <img
              src={image}
              alt={product.images[0]?.alt || product.name}
              width={600}
              height={800}
              loading={priority ? "eager" : "lazy"}
              {...(priority ? ({ fetchpriority: "high" } as Record<string, string>) : {})}
              decoding="async"
              className="product-card-image h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : null}
        </Link>

        {badge ? (
          <span className="pointer-events-none absolute left-2 top-2 z-10 rounded-[4px] bg-[#171512] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F0EDE1]">
            {badge}
          </span>
        ) : isLowStock ? (
          <span className="pointer-events-none absolute left-2 top-2 z-10 rounded-[4px] bg-[#FF4D14] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#171512]">
            {product.stock} left
          </span>
        ) : null}

        <button
          type="button"
          onClick={onWishlistClick}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
          className={`absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
            isWishlisted
              ? "border-[#FF4D14] bg-[#FF4D14] text-[#171512]"
              : "border-[#D9D2C2] bg-[#F7F4EA] text-[#171512] hover:border-[#171512]"
          }`}
        >
          <Heart size={14} className={isWishlisted ? "fill-current" : ""} aria-hidden="true" />
          <AnimatePresence>
            {likePulseKey > 0 ? (
              <motion.span
                key={likePulseKey}
                aria-hidden="true"
                initial={{ opacity: 1, y: 0, scale: 0.9 }}
                animate={{ opacity: 0, y: -20, scale: 1.1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
                className="pointer-events-none absolute -top-2 right-0 font-mono text-[11px] font-bold text-[#C2360A]"
              >
                +1
              </motion.span>
            ) : null}
          </AnimatePresence>
        </button>

        {product.stock <= 0 ? (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-[4px] bg-[#171512] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#F0EDE1]">
            Out of stock
          </span>
        ) : (
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={`Quick add ${product.name}`}
            className={`absolute bottom-2 right-2 z-10 inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-[6px] border px-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors duration-150 ${
              quickAdded
                ? "border-[#FF4D14] bg-[#FF4D14] text-[#171512]"
                : "border-[#171512] bg-[#171512] text-[#F0EDE1] hover:border-[#FF4D14] hover:bg-[#FF4D14] hover:text-[#171512]"
            }`}
          >
            {quickAdded ? (
              <>
                <Check size={12} aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag size={12} aria-hidden="true" />
                <span>Add</span>
              </>
            )}
          </button>
        )}
      </div>

      <Link
        to={productPath}
        state={{ productPreview: product }}
        className="mt-2.5 flex min-w-0 flex-1 flex-col justify-between gap-1"
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
          {formatCategoryLabel(product.category.name)}
        </span>
        <h3 className="line-clamp-2 min-w-0 text-sm font-medium leading-snug text-[var(--fg)]">
          {product.name}
        </h3>
        <span className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--fg)]">
          {formatINR(product.price)}
        </span>
      </Link>
    </article>
  );
}
