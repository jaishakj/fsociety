import { Heart, ShoppingBag } from "lucide-react";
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
  ribbon,
}: {
  product: Product;
  priority?: boolean;
  ribbon?: string;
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

  return (
    <article className="product-card group relative flex min-w-0 flex-col rounded-2xl border border-white/10 bg-[var(--color-panel)] p-3 transition-colors duration-200 hover:border-white/20">
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-black/25">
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

        {ribbon ? (
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-md border border-[#D4A017]/80 bg-[#5E0F18]/90 px-2 py-0.5 font-mono text-xs font-medium text-[#FFE08A] shadow-sm backdrop-blur-sm">
            {ribbon}
          </span>
        ) : null}

        {/* Compact 36px circle wishlist control */}
        <button
          type="button"
          onClick={onWishlistClick}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
          className={`absolute right-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] ${
            isWishlisted
              ? "border-[var(--color-signal)] bg-[var(--color-signal)] text-white"
              : "border-white/25 bg-black/45 text-white hover:bg-black/65"
          }`}
        >
          <Heart size={15} className={isWishlisted ? "fill-current" : ""} aria-hidden="true" />
        </button>

        {/* Quick add: always visible as a small button on mobile, hover/focus only on desktop */}
        {product.stock <= 0 ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            Out of stock
          </span>
        ) : (
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={`Quick add ${product.name}`}
            className="absolute bottom-2.5 right-2.5 z-10 inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-3 text-xs font-medium text-white backdrop-blur-md transition-all duration-200 hover:border-white/40 hover:bg-black/85 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100"
          >
            <ShoppingBag size={13} aria-hidden="true" />
            <span>{quickAdded ? "Added" : "Add"}</span>
          </button>
        )}
      </div>

      <Link
        to={productPath}
        state={{ productPreview: product }}
        className="mt-3 flex min-w-0 flex-1 flex-col justify-between gap-1.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
      >
        <span className="text-xs font-medium text-[var(--color-steel)]">
          {formatCategoryLabel(product.category.name)}
        </span>
        <h3 className="line-clamp-2 min-w-0 text-sm font-medium leading-snug text-[var(--color-paper)]">
          {product.name}
        </h3>
        <span className="mt-0.5 text-base font-semibold tabular-nums text-[var(--color-paper)]">
          {formatINR(product.price)}
        </span>
      </Link>
    </article>
  );
}
