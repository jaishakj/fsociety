import { AnimatePresence, motion } from "motion/react";
import { MapPin, MessageCircle, RotateCcw, Ruler, ShieldCheck, Truck, ZoomIn } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { DepthStackHero } from "@/components/hero/DepthStackHero";
import { ProductDetailSkeleton } from "@/components/feedback/Skeleton";
import { Magnetic } from "@/components/interactions/Magnetic";
import { ProductGalleryLightbox } from "@/components/product/ProductGalleryLightbox";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductSizePicker } from "@/components/product/ProductSizePicker";
import { SizeChartModal } from "@/components/product/SizeChartModal";
import { HeartActionIcon, PlusMinusIcon } from "@/components/shared/MorphIcons";
import { PageOverlay } from "@/components/shared/PageOverlay";
import { PaymentBadges } from "@/components/shared/PaymentBadges";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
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
      <AmbientGlow />

      <nav
        aria-label="Breadcrumb"
        className="relative z-10 mt-4 flex min-w-0 flex-wrap items-center gap-2 text-xs text-[var(--color-steel)] sm:text-sm md:mt-6"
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
          className="relative mx-auto aspect-[4/5] max-h-[68svh] overflow-hidden rounded-[28px] border border-white/10 bg-[var(--color-panel)]"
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
          {product.images.length > 1 ? (
            <span className="absolute bottom-3 left-3 rounded-full border border-white/10 bg-[var(--color-void)]/80 px-3 py-1.5 font-mono text-xs text-[var(--color-paper)] backdrop-blur">
              {selectedIndex + 1} / {product.images.length}
            </span>
          ) : null}
          <button
            type="button"
            data-cursor
            onClick={handleWishlistToggle}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className="absolute right-3 top-3 flex min-h-12 min-w-12 items-center justify-center rounded-full border border-white/15 bg-[var(--color-void)]/80 text-[var(--color-paper)] backdrop-blur transition-colors hover:bg-[var(--color-panel)]"
          >
            <HeartActionIcon active={isWishlisted} size={18} />
          </button>
        </div>

        {product.images.length > 1 ? (
          <div aria-label="Product photos" className="mobile-filter-scroll -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {product.images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                data-cursor
                aria-label={`Show image ${index + 1} of ${product.images.length}`}
                aria-pressed={index === selectedIndex}
                onClick={() => setSelectedIndex(index)}
                className={`h-20 w-16 flex-none overflow-hidden rounded-xl border-2 bg-[var(--color-panel)] transition-colors ${
                  index === selectedIndex ? "border-[var(--color-signal)]" : "border-white/10"
                }`}
              >
                <img src={image.url} alt="" className="h-full w-full object-cover object-center" />
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-signal)]">
              {formatCategoryLabel(product.category.name)}
            </span>
            {lowStock ? <Chip>Only {product.stock} left</Chip> : null}
          </div>
          <h1 className="mt-2 font-display text-3xl leading-tight text-[var(--color-paper)] sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-2 font-mono text-lg text-[var(--color-paper)]">
            {formatINR(product.price)}
          </p>
          {product.description ? (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--color-steel)]">
              {product.description}
            </p>
          ) : null}

          {availableSizes.length > 0 ? (
            <div className="mt-6 border-t border-white/10 pt-5">
              <ProductSizePicker
                sizes={availableSizes}
                value={selectedSize}
                onChange={setSelectedSize}
                onOpenSizeChart={() => setSizeChartOpen(true)}
              />
            </div>
          ) : (
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
              <span className="text-xs text-[var(--color-steel)]">{sizeProfile.fitType}</span>
              <button
                type="button"
                data-cursor
                onClick={() => setSizeChartOpen(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-[var(--color-paper)]"
              >
                <Ruler size={13} aria-hidden="true" />
                Size anatomy
              </button>
            </div>
          )}

          {!outOfStock ? (
            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
              <span className="text-sm text-[var(--color-steel)]">Quantity</span>
              <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[var(--color-panel)] p-1">
                <button
                  type="button"
                  data-cursor
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--color-steel)] transition-colors hover:bg-white/5 disabled:pointer-events-none disabled:opacity-30"
                >
                  <PlusMinusIcon minus size={14} />
                </button>
                <span className="font-mono w-8 text-center text-sm text-[var(--color-paper)]">{quantity}</span>
                <button
                  type="button"
                  data-cursor
                  aria-label="Increase quantity"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--color-steel)] transition-colors hover:bg-white/5 disabled:pointer-events-none disabled:opacity-30"
                >
                  <PlusMinusIcon size={14} />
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

      <div className="hidden md:block">
        <DepthStackHero
          title={product.name}
          subtitle={product.description ?? ""}
          imageUrl={activeImage?.url ?? ""}
          specs={[{ label: "Price", value: formatINR(product.price) }]}
        />
        {product.images.length > 1 ? (
          <div className="relative z-10 mt-4 flex gap-3 overflow-x-auto">
            {product.images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                data-cursor
                aria-label={`Show image ${index + 1} of ${product.images.length}`}
                aria-pressed={index === selectedIndex}
                onClick={() => setSelectedIndex(index)}
                className={`flex-shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${
                  index === selectedIndex ? "border-[var(--color-signal)]" : "border-transparent"
                }`}
              >
                <img src={image.url} alt={image.alt ?? product.name} width={96} height={120} className="h-28 w-24 object-cover" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {availableSizes.length > 0 ? (
        <div className="relative z-10 mt-8 hidden rounded-2xl border border-white/10 bg-[var(--color-panel)] p-5 sm:p-6 md:block">
          <ProductSizePicker
            sizes={availableSizes}
            value={selectedSize}
            onChange={setSelectedSize}
            onOpenSizeChart={() => setSizeChartOpen(true)}
          />
        </div>
      ) : (
        <div className="relative z-10 mt-8 hidden items-center justify-between rounded-2xl border border-white/10 bg-[var(--color-panel)] p-5 sm:p-6 md:flex">
          <div>
            <p className="text-sm text-[var(--color-paper)]">{sizeProfile.fitType}</p>
            <p className="mt-1 text-xs text-[var(--color-steel)]">{sizeProfile.fabricStretch} · {sizeProfile.modelReference}</p>
          </div>
          <button
            type="button"
            data-cursor
            onClick={() => setSizeChartOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-xs text-[var(--color-paper)] transition-colors hover:border-[var(--color-signal)] hover:text-[var(--color-signal)]"
          >
            <Ruler size={14} aria-hidden="true" />
            <span>Size chart &amp; body anatomy</span>
          </button>
        </div>
      )}

      <div className="relative z-10 mt-10 hidden flex-wrap items-center gap-4 md:flex">
        {!outOfStock ? (
          <div className="flex items-center gap-3 rounded-full border border-white/10 bg-[var(--color-panel)] px-3 py-2">
            <button
              type="button"
              data-cursor
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex min-h-12 min-w-12 items-center justify-center rounded-full text-[var(--color-steel)] transition-colors hover:bg-white/5 disabled:pointer-events-none disabled:opacity-30"
            >
              <PlusMinusIcon minus size={14} />
            </button>
            <span className="font-mono w-6 text-center text-sm text-[var(--color-paper)]">{quantity}</span>
            <button
              type="button"
              data-cursor
              aria-label="Increase quantity"
              disabled={quantity >= product.stock}
              onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              className="flex min-h-12 min-w-12 items-center justify-center rounded-full text-[var(--color-steel)] transition-colors hover:bg-white/5 disabled:pointer-events-none disabled:opacity-30"
            >
              <PlusMinusIcon size={14} />
            </button>
          </div>
        ) : null}

        <Magnetic>
          <Button variant="primary" data-cursor disabled={outOfStock} onClick={handleAddToBag}>
            {outOfStock ? "Out of stock" : added ? "Added to bag" : "Add to bag"}
          </Button>
        </Magnetic>

        <button
          type="button"
          data-cursor
          onClick={handleWishlistToggle}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="flex min-h-12 min-w-12 items-center justify-center rounded-full border border-white/10 bg-[var(--color-panel)] text-[var(--color-paper)] transition-colors hover:bg-white/5"
        >
          <HeartActionIcon active={isWishlisted} size={18} />
        </button>

        <Chip>{formatCategoryLabel(product.category.name)}</Chip>
        {lowStock ? <Chip>Only {product.stock} left</Chip> : null}
        {product.images.length > 0 ? (
          <button
            type="button"
            data-cursor
            onClick={() => setGalleryOpen(true)}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/10 bg-[var(--color-panel)] px-4 text-xs text-[var(--color-steel)] transition-colors hover:border-white/25 hover:text-[var(--color-paper)]"
          >
            <ZoomIn size={14} aria-hidden="true" />
            <span>Zoom gallery</span>
          </button>
        ) : null}
      </div>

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
      <section aria-label="Delivery and fit details" className="relative z-10 mt-8 grid gap-4 rounded-3xl border border-white/10 bg-[var(--color-panel)] p-5 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-signal)]">
            Delivery &amp; Serviceability
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative flex min-h-11 flex-1 items-center rounded-xl border border-white/10 bg-[var(--color-void)] px-3 focus-within:border-[var(--color-signal)]">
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
              className="mt-4 rounded-2xl border border-white/10 bg-[var(--color-void)] p-3.5"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-signal)]">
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
                <p role="alert" className="mt-2 text-xs text-[var(--color-signal)]">
                  {notifyError}
                </p>
              ) : null}
            </form>
          ) : null}

          {pincode.length > 0 && !pincodeEstimate ? (
            <p role="alert" className="mt-2 text-xs text-[var(--color-signal)]">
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
          <div className="flex items-center gap-2 text-[var(--color-paper)]">
            <ShieldCheck size={15} className="shrink-0 text-[var(--color-signal)]" aria-hidden="true" />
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
