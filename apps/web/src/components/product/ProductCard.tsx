import gsap from "gsap";
import { ShoppingBag } from "lucide-react";
import type { MouseEvent } from "react";
import { useRef, useState, type MutableRefObject } from "react";
import { Link } from "react-router-dom";

import { useParticleBurst } from "@/components/feedback/ParticleBurst";
import { MouseSpotlight } from "@/components/interactions/MouseSpotlight";
import { ExpandingButton } from "@/components/shared/ExpandingButton";
import { HeartActionIcon } from "@/components/shared/MorphIcons";
import { useMouseSpotlight } from "@/hooks/useMouseSpotlight";
import { formatCategoryLabel } from "@/lib/categoryLabels";
import { formatINR } from "@/lib/pricing";
import { toCleanSlug } from "@/lib/slugs";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import type { Product } from "@/types/product";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const cardRef = useRef<HTMLElement>(null) as MutableRefObject<HTMLElement | null>;
  const isWishlisted = useWishlistStore((state) => state.has(product.id));
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const addItem = useCartStore((state) => state.addItem);
  const { burst } = useParticleBurst();
  const spotlight = useMouseSpotlight<HTMLElement>();
  const [quickAdded, setQuickAdded] = useState(false);

  function onMove(e: MouseEvent<HTMLElement>) {
    const el = cardRef.current;
    if (!el || window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(el, { rotateY: px * 8, rotateX: -py * 8, duration: 0.4, ease: "power3.out" });
  }

  function onLeave() {
    const el = cardRef.current;
    if (!el) return;
    gsap.to(el, { rotateY: 0, rotateX: 0, duration: 0.5, ease: "power3.out" });
  }

  function onWishlistClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!isWishlisted) {
      burst({ x: e.clientX, y: e.clientY, count: 8 });
    }
    toggleWishlist(product);
  }

  function onQuickAdd(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) return;
    const addedDirectly = addItem(product, 1);
    if (addedDirectly) {
      burst({ x: e.clientX, y: e.clientY, count: 8 });
      setQuickAdded(true);
      window.setTimeout(() => setQuickAdded(false), 1500);
    }
  }

  const image = product.images[0]?.url;
  const productPath = `/product/${toCleanSlug(product.slug || product.name)}`;

  return (
    <article
      ref={(node) => {
        cardRef.current = node;
        spotlight.ref.current = node;
      }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onPointerMove={spotlight.handlers.onPointerMove}
      onPointerLeave={spotlight.handlers.onPointerLeave}
      className="product-card group relative flex min-w-0 flex-col rounded-3xl border border-white/10 bg-[var(--color-panel)] p-3 sm:p-4"
      style={{ perspective: "800px" }}
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-black/40">
        <Link
          to={productPath}
          state={{ productPreview: product }}
          data-cursor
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
              className="product-card-image h-full w-full object-cover"
            />
          ) : null}
        </Link>
        {product.stock <= 0 ? (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-full border border-white/15 bg-[var(--color-void)]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--color-steel)] backdrop-blur">
            Out of stock
          </span>
        ) : (
          <button
            type="button"
            data-cursor
            onClick={onQuickAdd}
            aria-label={`Quick add ${product.name}`}
            className="absolute bottom-2 right-2 z-10 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[var(--color-void)]/85 px-3 font-mono text-[11px] text-[var(--color-paper)] backdrop-blur transition-colors hover:border-[var(--color-signal)] hover:text-[var(--color-signal)]"
          >
            <ShoppingBag size={12} aria-hidden="true" />
            <span>{quickAdded ? "Added" : "Quick add"}</span>
          </button>
        )}
        <ExpandingButton
          onClick={onWishlistClick}
          icon={<HeartActionIcon active={isWishlisted} />}
          label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          expandedLabel={isWishlisted ? "Saved" : "Save"}
          className="absolute right-2 top-2 z-10 min-w-12 justify-center border border-white/15 bg-[var(--color-panel)] px-3 hover:bg-[var(--color-void)]"
        />
      </div>
      <Link
        to={productPath}
        state={{ productPreview: product }}
        data-cursor
        className="mt-3 flex min-w-0 flex-1 flex-col justify-between gap-2 rounded-xl sm:mt-4"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-steel)]">
          {formatCategoryLabel(product.category.name)}
        </span>
        <div className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="line-clamp-2 min-w-0 text-sm text-[var(--color-paper)]">{product.name}</h3>
          <span className="font-mono shrink-0 rounded-full bg-black/30 px-2 py-1 text-xs text-[var(--color-signal)]">
            {formatINR(product.price)}
          </span>
        </div>
      </Link>
      <MouseSpotlight className="rounded-3xl" />
    </article>
  );
}
