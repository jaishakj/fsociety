import { AnimatePresence, motion } from "motion/react";
import { MapPin, MessageCircle, RotateCcw, Ruler, ShieldCheck, Truck, ZoomIn } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { ProductDetailSkeleton } from "@/components/feedback/Skeleton";
import { ProductGalleryLightbox } from "@/components/product/ProductGalleryLightbox";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductSizePicker } from "@/components/product/ProductSizePicker";
import { SizeChartModal } from "@/components/product/SizeChartModal";
import { MotionNumber, MotionTally } from "@/components/motion/MotionNumber";
import { HeartActionIcon } from "@/components/shared/MorphIcons";
import { PageOverlay } from "@/components/shared/PageOverlay";
import { PaymentBadges } from "@/components/shared/PaymentBadges";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { StateMessage } from "@/components/ui/StateMessage";
import { storeMeta } from "@/config/storeMeta";
import { useParticleBurst } from "@/components/feedback/ParticleBurst";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useProduct, useProducts, useRelatedProducts } from "@/hooks/useProducts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { api } from "@/lib/api";
import { extractApiErrorMessage } from "@/lib/apiError";
import { estimatePincodeDelivery, normalizePincode } from "@/lib/pincodeServiceability";
import { formatCategoryLabel } from "@/lib/categoryLabels";
import { formatINR } from "@/lib/pricing";
import { productSizesForCategory, type ProductSize } from "@/lib/productSizing";
import { pickCompleteTheLook } from "@/lib/recommendations";
import { buildProductSizeProfile } from "@/lib/sizeChartData";
import { humanizeProductSlug, toCleanSlug } from "@/lib/slugs";
import { useCartStore } from "@/stores/cartStore";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import type { Product } from "@/types/product";

const LOW_STOCK_THRESHOLD = 5;

export default function ProductPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as { productPreview?: Product } | null;
  const { data: product, isLoading, isError } = useProduct(slug, locationState?.productPreview);
  const { data: related } = useRelatedProducts(product?.category.slug, product?.id);
  const { data: catalogData } = useProducts({ page: 1, page_size: 100, sort: "newest" }, Boolean(product));
  const [added, setAdded] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [pincode, setPincode] = useState("");
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [notifySubmitting, setNotifySubmitting] = useState(false);
  const swipeStartXRef = useRef<number | null>(null);
  const addItem = useCartStore((state) => state.addItem);
  const isWishlisted = useWishlistStore((state) => (product ? state.has(product.id) : false));
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const recordView = useRecentlyViewedStore((state) => state.recordView);
  const recentViews = useRecentlyViewedStore((state) => state.items);
  const { burst } = useParticleBurst();
  const reduceMotion = useReducedMotion();

  const canonicalSlug = product ? toCleanSlug(product.slug || product.name) : slug ? toCleanSlug(slug) : undefined;
  const fallbackTitle = slug ? `${humanizeProductSlug(slug)} | FSOCIETY` : "Shop Apparel | FSOCIETY";

  const productJsonLd = useMemo(() => {
    if (!product) return null;
    const canonicalPath = `/product/${toCleanSlug(product.slug || product.name)}`;
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description ?? undefined,
      image: product.images.map((img) => img.url),
      category: formatCategoryLabel(product.category.name),
      url: typeof window !== "undefined" ? `${window.location.origin}${canonicalPath}` : canonicalPath,
      brand: {
        "@type": "Brand",
        name: "FSOCIETY",
      },
      offers: {
        "@type": "Offer",
        priceCurrency: product.currency,
        price: product.price,
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
      },
    };
  }, [product]);

  usePageMeta(
    product ? `${product.name} | FSOCIETY` : fallbackTitle,
    product?.description?.slice(0, 155) || "Discover FSOCIETY apparel built to stand out.",
    canonicalSlug ? `/product/${canonicalSlug}` : "/shop",
    {
      image: product?.images[0]?.url,
      type: "product",
      priceAmount: product?.price,
      priceCurrency: product?.currency,
      jsonLd: productJsonLd,
    },
  );

  // Redirect legacy spaced/uppercase product URLs to canonical hyphenated lowercase slug.
  useEffect(() => {
    if (!product || !slug) return;
    const clean = toCleanSlug(product.slug || product.name);
    if (slug !== clean) {
      navigate(`/product/${clean}`, { replace: true });
    }
  }, [navigate, product, slug]);

  useEffect(() => {
    setSelectedIndex(0);
    setQuantity(1);
    setSelectedSize(null);
    setAdded(false);
    setSizeChartOpen(false);
    setGalleryOpen(false);
  }, [slug]);

  useEffect(() => {
    if (product) recordView(product);
  }, [product, recordView]);

  useEffect(() => {
    if (!added) return;
    const timeout = setTimeout(() => setAdded(false), 2000);
    return () => clearTimeout(timeout);
  }, [added]);

  if (isLoading || isError || !product) {
    return (
      <AnimatePresence mode="wait" initial={false}>
        {isLoading ? (
          <motion.div
            key="loading"
            initial={false}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.16 }}
          >
            <ProductDetailSkeleton />
          </motion.div>
        ) : (
          <motion.div
            key="error"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.22 }}
          >
            <StateMessage
              title="Product not found"
              description="This product may have been removed or the link is incorrect."
              action={
                <Link to="/shop" data-cursor className="text-[var(--color-signal)] underline">
                  Back to shop
                </Link>
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  const activeImage = product.images[selectedIndex] ?? product.images[0];
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= LOW_STOCK_THRESHOLD;
  const availableSizes = productSizesForCategory(
    product.category.slug,
    product.category.name,
    product.name,
  );
  const sizeProfile = buildProductSizeProfile(product);
  const pincodeEstimate = estimatePincodeDelivery(pincode, Number(product.price) * quantity);
  const completeLook = pickCompleteTheLook(product, catalogData?.items ?? [], 3);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    swipeStartXRef.current = event.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startX = swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (startX == null || product.images.length <= 1) return;
    const endX = event.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) < 42) return;
    setSelectedIndex((idx) =>
      delta < 0
        ? (idx + 1) % product.images.length
        : (idx - 1 + product.images.length) % product.images.length,
    );
  };

  const handleAddToBag = (event?: MouseEvent<HTMLButtonElement>) => {
    const wasAdded = addItem(product, quantity, selectedSize);
    setAdded(wasAdded);
    if (wasAdded && event) {
      burst({ x: event.clientX, y: event.clientY, count: 10 });
    }
  };

  const handleWishlistToggle = (event: MouseEvent<HTMLButtonElement>) => {
    if (product && !isWishlisted) burst({ x: event.clientX, y: event.clientY, count: 8 });
    toggleWishlist(product);
  };

  return (
    <motion.div
      className="relative pb-36 md:pb-24"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0.12 : 0.3 }}
    >
      <nav
        aria-label="Breadcrumb"
        className="relative z-10 mt-4 flex min-w-0 flex-wrap items-center gap-2 text-xs text-[var(--color-steel)] sm:text-sm md:mt-5"
      >
        <Link to="/" data-cursor className="hover:text-[var(--color-paper)]">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" data-cursor className="hover:text-[var(--color-paper)]">
          Shop
        </Link>
        <span>/</span>
        <span>{formatCategoryLabel(product.category.name)}</span>
        <span>/</span>
        <span className="text-[var(--color-paper)]">{product.name}</span>
      </nav>

      <section aria-label={`${product.name} product details`} className="relative z-10 mt-3 md:hidden">
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative mx-auto aspect-[4/5] max-h-[42svh] w-full overflow-hidden rounded-2xl border border-white/10 bg-[var(--color-panel)]"
        >
          {activeImage ? (
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              aria-label={`Zoom image of ${product.name}`}
              className="block h-full w-full"
            >
              <img
                src={activeImage.url}
                alt={activeImage.alt ?? product.name}
                width={640}
                height={800}
                className="h-full w-full object-contain object-center"
              />
            </button>
          ) : (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[var(--color-steel)]">
              Product image unavailable
            </div>
          )}
          <button
            type="button"
            onClick={handleWishlistToggle}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/75"
          >
            <HeartActionIcon active={isWishlisted} size={16} />
          </button>
        </div>

        {/* Compact swipe dots on mobile */}
        {product.images.length > 1 ? (
          <div aria-label="Product photo pagination" className="mt-2.5 flex items-center justify-center gap-1.5">
            {product.images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                aria-label={`Show image ${index + 1} of ${product.images.length}`}
                aria-pressed={index === selectedIndex}
                onClick={() => setSelectedIndex(index)}
                className={`h-2 rounded-full transition-all ${
                  index === selectedIndex
                    ? "w-5 bg-[var(--color-signal)]"
                    : "w-2 bg-white/30"
                }`}
              />
            ))}
          </div>
        ) : null}

        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--color-steel)]">
              {formatCategoryLabel(product.category.name)}
            </span>
            {lowStock ? <Chip>Only {product.stock} left</Chip> : null}
          </div>
          <h1 className="mt-1 font-display text-2xl leading-tight text-[var(--color-paper)]">
            {product.name}
          </h1>
          <p className="mt-1 font-mono text-lg font-medium text-[var(--text)]">
            {formatINR(product.price)}
          </p>
          <p className="mt-1 font-mono text-xs font-medium text-[var(--orange-deep)]">
            ₹69 off ₹699+ with SEIICHI69
          </p>

          {availableSizes.length > 0 ? (
            <div className="mt-3">
              <ProductSizePicker
                sizes={availableSizes}
                value={selectedSize}
                onChange={setSelectedSize}
                onOpenSizeChart={() => setSizeChartOpen(true)}
              />
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-[var(--color-steel)]">{sizeProfile.fitType}</span>
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-[var(--color-paper)]"
              >
                <Ruler size={13} aria-hidden="true" />
                Size anatomy
              </button>
            </div>
          )}

          <div className="mt-3 flex items-center gap-2">
            <Button
              variant="heat"
              disabled={outOfStock}
              onClick={handleAddToBag}
              className="flex-1"
            >
              {outOfStock ? "Out of stock" : added ? "Added to bag" : "Add to bag"}
            </Button>
          </div>

          {product.description ? (
            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[var(--color-steel)]">
              {product.description}
            </p>
          ) : null}

          {!outOfStock ? (
            <div className="mt-5 flex items-center justify-between border-t border-[var(--fg-line)] pt-4">
              <span className="text-sm text-[var(--fg-muted)]">Quantity</span>
              <div className="flex items-center gap-1 rounded-full border border-[var(--fg-line-strong)] bg-[var(--surface-card)] p-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-[var(--fg)] transition-colors hover:bg-[var(--surface-well)] disabled:pointer-events-none disabled:opacity-30"
                >
                  −
                </button>
                <span className="font-mono w-8 text-center text-sm font-semibold text-[var(--fg)]">
                  <MotionNumber value={quantity} variant="stepper" grouping={false} />
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-[var(--fg)] transition-colors hover:bg-[var(--surface-well)] disabled:pointer-events-none disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-4 space-y-1.5 rounded-2xl border border-white/10 bg-[var(--color-panel)] p-3.5 text-xs text-[var(--color-steel)]">
            <p className="text-[var(--color-paper)]">
              {sizeProfile.fitType} · {sizeProfile.fabricStretch}
            </p>
            <p>{product.model_fit || sizeProfile.modelReference}</p>
            {product.fabric ? <p>Fabric: {product.fabric}</p> : null}
            {product.care ? <p>Care: {product.care}</p> : null}
            {product.length ? <p>Length: {product.length}</p> : null}
            {product.blouse ? <p>Blouse: {product.blouse}</p> : null}
            <p>
              Prepaid (UPI, Cards) &amp; COD (+₹49) ·{" "}
              <Link to="/shipping" className="text-[var(--color-paper)] underline underline-offset-4">
                Returns &amp; size exchanges
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Desktop split gallery (58% width) + sticky buy panel in first viewport */}
      <section aria-label={`${product.name} purchase details`} className="relative z-10 mt-5 hidden gap-8 md:grid md:grid-cols-12 md:items-start">
        {/* Left gallery (>=55% width) with vertical thumbnail rail */}
        <div className="flex gap-3 md:col-span-7">
          {product.images.length > 1 ? (
            <div aria-label="Product thumbnails" className="flex w-20 flex-none flex-col gap-2.5 overflow-y-auto">
              {product.images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  aria-label={`Show image ${index + 1} of ${product.images.length}`}
                  aria-pressed={index === selectedIndex}
                  onClick={() => setSelectedIndex(index)}
                  className={`aspect-[4/5] w-full overflow-hidden rounded-xl border-2 bg-[var(--color-panel)] transition-colors ${
                    index === selectedIndex ? "border-[var(--color-signal)]" : "border-white/10 hover:border-white/30"
                  }`}
                >
                  <img src={image.url} alt={image.alt ?? product.name} className="h-full w-full object-cover object-top" />
                </button>
              ))}
            </div>
          ) : null}

          <div
            style={{ viewTransitionName: "active-product-media" }}
            className="relative min-w-0 flex-1 overflow-hidden rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)]"
          >
            {activeImage ? (
              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                aria-label={`Zoom image of ${product.name}`}
                className="relative block aspect-[4/5] max-h-[70vh] w-full overflow-hidden"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.img
                    key={activeImage.id ?? activeImage.url}
                    src={activeImage.url}
                    alt={activeImage.alt ?? product.name}
                    initial={reduceMotion ? false : { opacity: 0.35, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0.25, scale: 0.99 }}
                    transition={reduceMotion ? { duration: 0.08 } : { duration: 0.22, ease: [0.215, 0.61, 0.355, 1] }}
                    className="h-full w-full object-contain object-center"
                  />
                </AnimatePresence>
              </button>
            ) : (
              <div className="flex h-[520px] items-center justify-center px-6 text-center text-sm text-[var(--color-steel)]">
                Product image unavailable
              </div>
            )}
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              aria-label="Zoom gallery"
              className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-3 text-xs font-medium text-white backdrop-blur transition-colors hover:bg-black/80"
            >
              <ZoomIn size={14} aria-hidden="true" />
              <span>Zoom</span>
            </button>
          </div>
        </div>

        {/* Right sticky buy panel */}
        <div className="md:sticky md:top-20 md:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--color-steel)]">
              {formatCategoryLabel(product.category.name)}
            </span>
            {lowStock ? <Chip>Only {product.stock} left</Chip> : null}
          </div>

          <h1 className="mt-2 font-display text-3xl leading-[1.08] text-[var(--color-paper)] lg:text-[36px]">
            {product.name}
          </h1>

          <p className="mt-3 font-mono text-xl font-bold text-[var(--fg)]">
            {formatINR(product.price)}
          </p>
          <p className="mt-1.5 font-mono text-xs font-medium text-[var(--fg-accent)]">
            ₹69 off ₹699+ with SEIICHI69
          </p>
          {!outOfStock && product.stock <= 7 ? (
            <div className="mt-2 flex items-center gap-2">
              <MotionTally filled={product.stock} total={7} label={`${product.stock} in stock`} />
              <span className="font-mono text-xs text-[var(--fg-muted)]">{product.stock} left in stock</span>
            </div>
          ) : null}

          {availableSizes.length > 0 ? (
            <div className="mt-5 border-t border-white/10 pt-4">
              <ProductSizePicker
                sizes={availableSizes}
                value={selectedSize}
                onChange={setSelectedSize}
                onOpenSizeChart={() => setSizeChartOpen(true)}
              />
            </div>
          ) : (
            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
              <span className="text-sm text-[var(--color-steel)]">{sizeProfile.fitType}</span>
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-[var(--color-paper)] transition-colors hover:border-white/35"
              >
                <Ruler size={13} aria-hidden="true" />
                <span>Size chart</span>
              </button>
            </div>
          )}

          <div className="mt-5 flex items-center gap-2.5">
            {!outOfStock ? (
              <div className="flex h-11 items-center gap-1 rounded-full border border-[var(--fg-line-strong)] bg-[var(--surface-card)] px-1.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-[var(--fg)] transition-colors hover:bg-[var(--surface-well)] disabled:pointer-events-none disabled:opacity-30"
                >
                  −
                </button>
                <span className="font-mono w-7 text-center text-sm font-semibold text-[var(--fg)]">
                  <MotionNumber value={quantity} variant="stepper" grouping={false} />
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-[var(--fg)] transition-colors hover:bg-[var(--surface-well)] disabled:pointer-events-none disabled:opacity-30"
                >
                  +
                </button>
              </div>
            ) : null}

            <Button
              variant="heat"
              disabled={outOfStock}
              onClick={handleAddToBag}
              className="flex-1"
            >
              {outOfStock ? "Out of stock" : added ? "Added to bag" : "Add to bag"}
            </Button>

            <button
              type="button"
              onClick={handleWishlistToggle}
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border border-[var(--fg-line-strong)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg)]"
            >
              <HeartActionIcon active={isWishlisted} size={17} />
            </button>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[var(--color-steel)]">
            Free shipping over ₹1,999 · COD (+₹49) available ·{" "}
            <Link to="/shipping" className="text-[var(--color-paper)] underline underline-offset-4 hover:text-[var(--color-signal)]">
              Returns &amp; exchanges
            </Link>
          </p>

          <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/12 bg-[var(--color-panel)] px-3 focus-within:border-[var(--color-signal)]">
            <MapPin size={14} className="shrink-0 text-[var(--color-steel)]" aria-hidden="true" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              aria-label="Check delivery pincode inline"
              placeholder="PIN code for delivery date (e.g. 600001)"
              value={pincode}
              onChange={(e) => {
                const normalized = normalizePincode(e.target.value);
                setPincode(normalized);
                try {
                  if (normalized) {
                    window.sessionStorage.setItem("fsociety.checked-pincode", normalized);
                  } else {
                    window.sessionStorage.removeItem("fsociety.checked-pincode");
                  }
                } catch {
                  // Storage unavailable.
                }
              }}
              className="h-10 w-full bg-transparent text-xs text-[var(--color-paper)] outline-none placeholder:text-[var(--color-steel)]"
            />
          </div>
          {pincode.length > 0 && !pincodeEstimate ? (
            <p role="alert" className="mt-1.5 text-xs text-[var(--color-signal)]">
              Enter a valid 6-digit PIN.
            </p>
          ) : pincodeEstimate ? (
            <p className="mt-1.5 text-xs text-[var(--color-paper)]">
              {pincodeEstimate.windowLabel} · {pincodeEstimate.cityHint}
            </p>
          ) : null}

          {product.description ? (
            <p className="mt-5 border-t border-white/10 pt-4 text-sm leading-relaxed text-[var(--color-steel)]">
              {product.description}
            </p>
          ) : null}
        </div>
      </section>

      {/* Buy-box summary: fit, fabric/care (when present in data), returns & payment methods */}
      <div className="relative z-10 mt-5 hidden flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[var(--color-panel)]/70 px-5 py-3.5 text-xs text-[var(--color-steel)] md:flex">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span>
            <strong className="text-[var(--color-paper)]">Fit:</strong> {sizeProfile.fitType} ({product.model_fit || sizeProfile.modelReference})
          </span>
          {product.fabric ? (
            <span>
              <strong className="text-[var(--color-paper)]">Fabric:</strong> {product.fabric}
            </span>
          ) : null}
          {product.care ? (
            <span>
              <strong className="text-[var(--color-paper)]">Care:</strong> {product.care}
            </span>
          ) : null}
          {product.length ? (
            <span>
              <strong className="text-[var(--color-paper)]">Length:</strong> {product.length}
            </span>
          ) : null}
          {product.blouse ? (
            <span>
              <strong className="text-[var(--color-paper)]">Blouse:</strong> {product.blouse}
            </span>
          ) : null}
          <Link to="/shipping" data-cursor className="text-[var(--color-paper)] underline underline-offset-4 hover:text-[var(--color-signal)]">
            Returns &amp; exchanges on unworn items
          </Link>
        </div>
        <PaymentBadges compact />
      </div>

      {/* Fit summary, delivery pincode estimator & transparent trust strip */}
      <section aria-label="Delivery and fit details" className="relative z-10 mt-8 grid gap-4 rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-5 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--orange-deep)]">
            Delivery &amp; Serviceability
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative flex min-h-11 flex-1 items-center rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3 focus-within:border-[var(--orange)]">
              <MapPin size={14} className="mr-2 shrink-0 text-[var(--color-steel)]" aria-hidden="true" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                aria-label="Check delivery pincode"
                placeholder="Enter 6-digit pincode (e.g. 600001)"
                value={pincode}
                onChange={(e) => {
                  const normalized = normalizePincode(e.target.value);
                  setPincode(normalized);
                  try {
                    if (normalized) {
                      window.sessionStorage.setItem("fsociety.checked-pincode", normalized);
                    } else {
                      window.sessionStorage.removeItem("fsociety.checked-pincode");
                    }
                  } catch {
                    // Storage unavailable.
                  }
                }}
                className="w-full bg-transparent font-mono text-xs text-[var(--color-paper)] outline-none placeholder:font-sans placeholder:text-[var(--color-steel)]"
              />
            </div>
          </div>
          {outOfStock ? (
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                setNotifyError(null);
                setNotifyStatus(null);
                const targetSlug = canonicalSlug ?? product.slug;
                setNotifySubmitting(true);
                try {
                  const { data } = await api.post<{ message: string }>(
                    `/products/${encodeURIComponent(targetSlug)}/notify-me`,
                    { email: notifyEmail.trim() },
                  );
                  setNotifyStatus(
                    data?.message || "You're on the list — we'll email you when it's back.",
                  );
                  setNotifyEmail("");
                } catch (err) {
                  setNotifyError(
                    extractApiErrorMessage(err, "Enter a valid email address to join the waitlist."),
                  );
                } finally {
                  setNotifySubmitting(false);
                }
              }}
              className="mt-4 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] p-3.5"
            >
              <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--orange-deep)]">
                Out of stock · Notify me
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  type="email"
                  required
                  aria-label="Email for back-in-stock alert"
                  placeholder="you@example.com"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  className="min-h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-[var(--color-panel)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
                <Button type="submit" variant="outline" disabled={notifySubmitting} className="min-h-10 px-4 text-xs">
                  {notifySubmitting ? "Saving…" : "Notify me"}
                </Button>
              </div>
              {notifyStatus ? (
                <p role="status" className="mt-2 text-xs text-[var(--color-paper)]">
                  {notifyStatus}
                </p>
              ) : null}
              {notifyError ? (
                <p role="alert" className="mt-2 text-xs font-medium text-[var(--orange-deep)]">
                  {notifyError}
                </p>
              ) : null}
            </form>
          ) : null}

          {pincode.length > 0 && !pincodeEstimate ? (
            <p role="alert" className="mt-2 text-xs font-medium text-[var(--orange-deep)]">
              Enter a valid 6-digit PIN.
            </p>
          ) : pincodeEstimate ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-paper)]">
              <span>{pincodeEstimate.windowLabel}</span>
              <span className="text-[var(--color-steel)]">{pincodeEstimate.cityHint}</span>
              <span className="text-[var(--color-steel)]">
                {pincodeEstimate.codAvailable ? "COD & Prepaid available" : "Prepaid courier only"}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-xs text-[var(--color-steel)]">
              Dispatches from Chennai · Free shipping on orders ₹1,999+.
            </p>
          )}
        </div>

        <div className="grid gap-2 border-t border-white/10 pt-4 text-xs text-[var(--color-steel)] md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <div className="flex items-center gap-2 text-[var(--ink)]">
            <ShieldCheck size={15} className="shrink-0 text-[var(--orange-deep)]" aria-hidden="true" />
            <span>{`Encrypted checkout & verified stock (${product.stock} available)`}</span>
          </div>
          <div className="flex items-center gap-2">
            <Truck size={15} className="shrink-0 text-[var(--color-steel)]" aria-hidden="true" />
            <span>{sizeProfile.fabricStretch} · {sizeProfile.fitType}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link to="/returns" data-cursor className="inline-flex items-center gap-1.5 text-[var(--color-paper)] underline underline-offset-4">
              <RotateCcw size={13} aria-hidden="true" />
              Shipping &amp; returns info
            </Link>
            {storeMeta.whatsappUrl ? (
              <a href={storeMeta.whatsappUrl} target="_blank" rel="noreferrer" data-cursor className="inline-flex items-center gap-1.5 text-[var(--color-signal)] underline underline-offset-4">
                <MessageCircle size={13} aria-hidden="true" />
                Ask on WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <PageOverlay>
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[var(--color-void)]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_32px_rgb(0_0_0/0.25)] backdrop-blur-xl md:hidden">
          <Button variant="primary" disabled={outOfStock} onClick={handleAddToBag} className="w-full">
            {outOfStock ? "Out of stock" : added ? "Added to bag" : "Add to bag"}
          </Button>
        </div>
      </PageOverlay>

      {completeLook.length > 0 ? (
        <section className="relative z-10 mt-20">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">Pair with</p>
          <h2 className="mt-2 font-display text-2xl text-[var(--color-paper)]">Complete the look</h2>
          <div className="mt-6">
            <ProductGrid products={completeLook} />
          </div>
        </section>
      ) : null}

      {related && related.length > 0 ? (
        <section className="relative z-10 mt-20">
          <h2 className="font-display text-2xl text-[var(--color-paper)]">You might also like</h2>
          <div className="mt-6">
            <ProductGrid products={related} />
          </div>
        </section>
      ) : null}

      {recentViews.filter((item) => item.id !== product.id && Number(item.price) >= 99).length > 0 ? (
        <section className="relative z-10 mt-20">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">
            Jump back in
          </p>
          <h2 className="mt-2 font-display text-2xl text-[var(--color-paper)]">Recently viewed</h2>
          <div className="mt-5 flex gap-3 overflow-x-auto pb-2">
            {recentViews
              .filter((item) => item.id !== product.id && Number(item.price) >= 99)
              .slice(0, 6)
              .map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${toCleanSlug(item.slug || item.name)}`}
                  data-cursor
                  className="group w-36 flex-none overflow-hidden rounded-2xl border border-white/10 bg-[var(--color-panel)] transition-colors hover:border-white/25"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      width={144}
                      height={180}
                      className="aspect-[4/5] w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-[4/5] w-full bg-black/40" />
                  )}
                  <div className="p-2.5">
                    <p className="truncate text-xs text-[var(--color-paper)]">{item.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--color-signal)]">
                      {formatINR(item.price)}
                    </p>
                  </div>
                </Link>
              ))}
          </div>
        </section>
      ) : null}

      <SizeChartModal
        open={sizeChartOpen}
        onClose={() => setSizeChartOpen(false)}
        product={product}
        selectedSize={selectedSize}
        onApplySize={(size) => setSelectedSize(size)}
      />

      <ProductGalleryLightbox
        open={galleryOpen}
        images={product.images}
        productName={product.name}
        selectedIndex={selectedIndex}
        onSelectIndex={setSelectedIndex}
        onClose={() => setGalleryOpen(false)}
      />
    </motion.div>
  );
}
