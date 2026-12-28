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

  function onWishlistClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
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
    <article className="product-card group relative flex min-w-0 flex-col rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-3 transition-colors duration-150 hover:border-[var(--ink-soft)]">
      <div className="relative aspect-[3/4] overflow-hidden rounded-[4px] bg-[var(--paper-sunk)]">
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
          <span className="pointer-events-none absolute left-2 top-2 z-10 rounded-[4px] bg-[var(--ink)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--paper)]">
            {badge}
          </span>
        ) : isLowStock ? (
          <span className="pointer-events-none absolute left-2 top-2 z-10 rounded-[4px] bg-[var(--orange)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#F7F4EA]">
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
              ? "border-[var(--orange)] bg-[var(--orange)] text-[#F7F4EA]"
              : "border-[var(--line)] bg-[var(--paper-raised)]/95 text-[var(--ink)] hover:border-[var(--ink)]"
          }`}
        >
          <Heart size={14} className={isWishlisted ? "fill-current" : ""} aria-hidden="true" />
        </button>

        {product.stock <= 0 ? (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-[4px] bg-[var(--ink)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--paper)]">
            Out of stock
          </span>
        ) : (
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={`Quick add ${product.name}`}
            className={`absolute bottom-2 right-2 z-10 inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[6px] border px-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] transition-all duration-150 focus-visible:opacity-100 md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100 ${
              quickAdded
                ? "border-[var(--orange)] bg-[var(--orange)] text-[#F7F4EA]"
                : "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] hover:border-[var(--orange)] hover:bg-[var(--orange)] hover:text-[#F7F4EA]"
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
        className="mt-3 flex min-w-0 flex-1 flex-col justify-between gap-1"
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
          {formatCategoryLabel(product.category.name)}
        </span>
        <h3 className="line-clamp-2 min-w-0 text-sm font-medium leading-snug text-[var(--ink)]">
          {product.name}
        </h3>
        <span className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
          {formatINR(product.price)}
        </span>
      </Link>
    </article>
  );
}
