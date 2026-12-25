import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { ChristmasDivider } from "@/components/christmas/ChristmasAssets";
import { ProductGridSkeleton } from "@/components/feedback/Skeleton";
import { DepthStackHero } from "@/components/hero/DepthStackHero";
import { ProductShowcaseSlider } from "@/components/home/ProductShowcaseSlider";
import { Magnetic } from "@/components/interactions/Magnetic";
import { ProductCard } from "@/components/product/ProductCard";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { isChristmasActive } from "@/config/christmasTheme";
import { useCategories, useProducts } from "@/hooks/useProducts";
import { formatCategoryLabel } from "@/lib/categoryLabels";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { rankPersonalizedProducts } from "@/lib/recommendations";
import { usePreferencesStore } from "@/stores/preferencesStore";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import type { Product } from "@/types/product";

const EMPTY_PRODUCTS: Product[] = [];
const NEW_ARRIVALS_COUNT = 4;

export default function HomePage() {
  usePageMeta("FSOCIETY | Dresses built to stand out", "Discover the latest FSOCIETY styles and shop the current collection.", "/");
  const { data, isLoading, isError, refetch } = useProducts({ page: 1, page_size: 100, sort: "newest" });
  const { data: categories, isLoading: categoriesLoading, isError: categoriesError } = useCategories();
  const reduceMotion = useReducedMotion();
  const products = data?.items ?? EMPTY_PRODUCTS;
  const recentProducts = useRecentlyViewedStore((state) => state.items);
  const wishlistItems = useWishlistStore((state) => state.items);
  const styleProfile = usePreferencesStore((state) => state.styleProfile);
  const personalizationAllowed = usePreferencesStore((state) => state.consent.personalization || !state.consent.decided);

  const personalizedPicks = useMemo(() => {
    if (!personalizationAllowed) return [];
    return rankPersonalizedProducts(
      products,
      { recentProducts, wishlistItems, styleProfile },
      new Set(),
      4,
    );
  }, [personalizationAllowed, products, recentProducts, styleProfile, wishlistItems]);
  const sareeProducts = useMemo(
    () => products.filter((product) => isSareeCategory(product.category.name, product.category.slug)),
    [products],
  );
  const sareeCategory = categories?.find((category) => isSareeCategory(category.name, category.slug)) ?? sareeProducts[0]?.category;
  const newArrivals = products.slice(0, NEW_ARRIVALS_COUNT);
  const dressProducts = useMemo(() => {
    const newArrivalIds = new Set(products.slice(0, NEW_ARRIVALS_COUNT).map((product) => product.id));
    return products.filter(
      (product) =>
        !newArrivalIds.has(product.id) &&
        !isSareeCategory(product.category.name, product.category.slug) &&
        !isExcludedClothingCategory(product.category.name, product.category.slug),
    );
  }, [products]);
  const [sareesForVisit, setSareesForVisit] = useState<Product[]>([]);
  const [dressesForVisit, setDressesForVisit] = useState<Product[]>([]);

  useEffect(() => {
    setSareesForVisit(chooseVisitRecommendations(sareeProducts, "fsociety.home.sarees", NEW_ARRIVALS_COUNT));
  }, [sareeProducts]);

  useEffect(() => {
    setDressesForVisit(chooseVisitRecommendations(dressProducts, "fsociety.home.dresses", dressProducts.length));
  }, [dressProducts]);

  const categoryTiles = useMemo(() => {
    if (!categories?.length) return [];
    const bySlug = new Map<string, { count: number; image: string | null }>();
    for (const product of products) {
      const slug = product.category.slug;
      const existing = bySlug.get(slug) ?? { count: 0, image: null };
      existing.count += 1;
      if (!existing.image && product.images[0]?.url) {
        existing.image = product.images[0].url;
      }
      bySlug.set(slug, existing);
    }
    return categories
      .map((category) => {
        const meta = bySlug.get(category.slug);
        return {
          id: category.id,
          slug: category.slug,
          name: formatCategoryLabel(category.name),
          count: meta?.count ?? 0,
          image: meta?.image ?? null,
        };
      })
      .filter((tile) => tile.count > 0 && Boolean(tile.image));
  }, [categories, products]);

  const christmas = isChristmasActive();
  const christmasEdit = useMemo(() => {
    if (!christmas) return [];
    const inStock = products.filter((p) => p.stock > 0);
    const preferredPatterns = [
      /red polka ruffle romper/i,
      /teal butterfly bow skirt/i,
      /navy ruffle halter maxi/i,
      /\b(red|crimson|maroon|scarlet|ruby|emerald|green|teal|gold|golden|velvet|satin|party|sequin|wine)\b/i,
    ];
    const picked: Product[] = [];
    const seen = new Set<string>();
    for (const pattern of preferredPatterns) {
      for (const item of inStock) {
        if (picked.length >= 4) break;
        if (seen.has(item.id)) continue;
        if (pattern.test(`${item.name} ${item.description ?? ""}`)) {
          picked.push(item);
          seen.add(item.id);
        }
      }
    }
    return picked;
  }, [christmas, products]);

  const pieceCount = data?.total ?? products.length;

  return (
    <div className="relative pb-24">
      <AmbientGlow />

      <DepthStackHero
        eyebrow="New Collection"
        title="HIT HARD"
        subtitle="Dresses built for the person who refuses to blend in."
        imageUrl="/hero-model.png"
        imageAlt="FSOCIETY interactive mascot"
        cta={{ label: "Shop dresses", to: "/shop?category=dress" }}
        secondaryCta={{ label: "Browse all styles", to: "/shop" }}
        specs={[
          { label: "Drop", value: "SS26" },
          ...(pieceCount > 0 ? [{ label: "Pieces", value: String(pieceCount) }] : []),
        ]}
      />

      <section className="relative z-10 mt-20">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--color-steel)]">Find your edit</p>
            <h2 className="mt-2 font-display text-3xl text-[var(--color-paper)] sm:text-[40px]">Shop by category</h2>
          </div>
          <Link to="/shop" className="shrink-0 text-sm font-medium text-[var(--color-paper)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]">All styles <span aria-hidden="true">↗</span></Link>
        </div>
        {categoryTiles.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categoryTiles.map((tile) => (
              <Link
                key={tile.id}
                to={`/shop?category=${encodeURIComponent(tile.slug)}`}
                className="group relative flex aspect-[4/3] items-end overflow-hidden rounded-2xl border border-white/15 bg-[var(--color-panel)] p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
              >
                {tile.image ? (
                  <img
                    src={tile.image}
                    alt={tile.name}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                ) : null}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/32 to-transparent"
                />
                <div className="relative z-10 flex w-full items-end justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold tracking-[-0.015em] text-white">
                      {tile.name}
                    </h3>
                    <p className="mt-0.5 text-sm font-medium tabular-nums text-white/90">
                      {tile.count} {tile.count === 1 ? "piece" : "pieces"}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-sm transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-steel)]">{categoriesLoading ? "Loading categories…" : categoriesError ? "Categories are temporarily unavailable." : "Categories will appear here as the collection grows."}</p>
        )}
      </section>

      {christmas && christmasEdit.length > 0 ? (
        <section className="relative z-10 mt-20">
          <ChristmasDivider className="mb-8" />
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#D4A017]">
                Festive curation · In stock
              </p>
              <h2 className="mt-2 font-display text-3xl text-[var(--color-paper)] sm:text-[40px]">
                The Christmas Edit
              </h2>
            </div>
            <Link
              to="/shop?in_stock=1"
              className="shrink-0 text-sm font-medium text-[var(--color-paper)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4A017]"
            >
              View all <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-5 lg:grid-cols-4">
            {christmasEdit.map((product) => (
              <ProductCard key={product.id} product={product} ribbon="Christmas Edit" />
            ))}
          </div>
        </section>
      ) : null}

      {sareeCategory && sareesForVisit.length > 0 ? (
        <ProductSection eyebrow="The saree edit" title="Timeless drapes. Contemporary attitude." products={sareesForVisit} href={`/shop?category=${encodeURIComponent(sareeCategory.slug)}`} linkLabel="View the edit" />
      ) : null}

      {personalizedPicks.length > 0 ? (
        <ProductSection eyebrow="Tailored to your taste" title="Picked for your style" products={personalizedPicks} href="/settings" linkLabel="Edit style profile" />
      ) : null}

      {dressesForVisit.length > 0 ? (
        <ProductShowcaseSlider
          eyebrow="Beyond the latest drop"
          title="The clothing edit"
          subtitle="Tap any card or use the arrows to expand silhouettes across the current drop."
          products={dressesForVisit}
          href="/shop"
          linkLabel="Browse all styles"
        />
      ) : null}

      <section className="relative z-10 mt-20 grid overflow-hidden rounded-3xl bg-[var(--color-signal)] text-[var(--color-void)] md:grid-cols-[1fr_auto] md:items-end">
        <div className="p-7 sm:p-10">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.12em]">Wear your own point of view</p>
          <h2 className="mt-4 max-w-2xl font-display text-3xl leading-tight sm:text-5xl">A little less expected. A lot more you.</h2>
        </div>
        <Link to="/shop" className="mx-7 mb-7 inline-flex items-center gap-2 self-end text-sm font-semibold underline decoration-current/40 underline-offset-4 transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-void)] sm:mx-10 sm:mb-10">
          Explore the collection <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <section className="relative z-10 mt-20">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--color-steel)]">Fresh from the collection</p>
            <h2 className="mt-2 font-display text-3xl text-[var(--color-paper)]">New arrivals</h2>
          </div>
          <Link to="/shop" data-cursor className="shrink-0 text-sm text-[var(--color-steel)] transition-colors hover:text-[var(--color-paper)]">View all</Link>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {isError ? (
            <motion.div
              key="error"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.2 }}
            >
              <StateMessage title="Couldn't load new arrivals" action={<Button variant="outline" data-cursor onClick={() => refetch()}>Retry</Button>} />
            </motion.div>
          ) : isLoading ? (
            <motion.div
              key="loading"
              initial={false}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.16 }}
            >
              <ProductGridSkeleton count={4} className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4" />
            </motion.div>
          ) : newArrivals.length === 0 ? (
            <motion.p
              key="empty"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.2 }}
              className="text-[var(--color-steel)]"
            >
              New pieces will appear here as they arrive.
            </motion.p>
          ) : (
            <motion.div
              key="content"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.26 }}
              className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4"
            >
              {newArrivals.map((product) => <ProductCard key={product.id} product={product} />)}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section className="relative z-10 mt-20 rounded-3xl border border-white/10 bg-[var(--color-panel)] p-7 sm:p-10">
        <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--color-steel)]">
              Built in Chennai
            </p>
            <h2 className="mt-3 font-display text-3xl text-[var(--color-paper)] sm:text-4xl">
              Statement silhouettes, transparent from cart to doorstep.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--color-steel)]">
              Every order dispatches from Chennai with pincode-level delivery estimates, interactive body-anatomy sizing, free shipping over ₹1,999, and optional Cash on Delivery—backed by real customer support.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Link
              to="/about"
              data-cursor
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 px-5 text-xs font-medium text-[var(--color-paper)] transition-colors hover:bg-white/5"
            >
              Our story <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              data-cursor
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--color-signal)]/40 bg-[var(--color-signal)]/10 px-5 text-xs font-medium text-[var(--color-signal)] transition-colors hover:bg-[var(--color-signal)]/20"
            >
              Contact support
            </Link>
          </div>
        </div>
      </section>

      <section className="relative z-10 mt-20 flex flex-col items-start justify-between gap-6 border-t border-white/10 pt-8 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--color-steel)]">FSOCIETY / New collection</p>
          <h2 className="mt-3 font-display text-3xl text-[var(--color-paper)] sm:text-4xl">Your next favourite starts here.</h2>
        </div>
        <Link to="/shop"><Magnetic strength={6}><Button>Explore all styles</Button></Magnetic></Link>
      </section>
    </div>
  );
}

function ProductSection({ eyebrow, title, products, href, linkLabel }: {
  eyebrow: string;
  title: string;
  products: Product[];
  href: string;
  linkLabel: string;
}) {
  return (
    <section className="relative z-10 mt-20">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div><p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--color-steel)]">{eyebrow}</p><h2 className="mt-2 font-display text-3xl text-[var(--color-paper)] sm:text-[40px]">{title}</h2></div>
        <Link to={href} className="shrink-0 text-sm text-[var(--color-steel)] transition-colors hover:text-[var(--color-paper)]">{linkLabel}</Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-5 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    </section>
  );
}

function isSareeCategory(name: string, slug: string): boolean {
  return /saree/i.test(`${name} ${slug}`);
}

function isExcludedClothingCategory(name: string, slug: string): boolean {
  const category = `${name} ${slug}`.toLowerCase().replace(/[^a-z0-9]+/g, " ");
  return /\b(?:foot\s*wear|footwear|shoes?|sandals?|slippers?|sneakers?|boots?|inner\s*wear|underwear|lingerie|intimates?|bras?|briefs?)\b/.test(category);
}

function chooseVisitRecommendations(products: Product[], storageKey: string, limit: number): Product[] {
  if (products.length === 0 || limit <= 0) return [];

  let previousIds: string[] = [];
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(stored)) previousIds = stored.filter((id): id is string => typeof id === "string");
  } catch {
    // Storage can be unavailable in private browsing; random recommendations still work.
  }

  const count = Math.min(limit, products.length);
  const previouslySeen = new Set(previousIds);
  const fresh = shuffleProducts(products.filter((product) => !previouslySeen.has(product.id)));
  const selectedIds = new Set(fresh.slice(0, count).map((product) => product.id));
  const remaining = shuffleProducts(products.filter((product) => !selectedIds.has(product.id)));
  let selection = [...fresh.slice(0, count), ...remaining].slice(0, count);

  if (selection.length > 1 && selection.map((product) => product.id).join("|") === previousIds.join("|")) {
    selection = [...selection.slice(1), selection[0]];
  }

  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(selection.map((product) => product.id)));
  } catch {
    // Storage can be unavailable in private browsing; the current view remains randomized.
  }

  return selection;
}

function shuffleProducts(products: Product[]): Product[] {
  const shuffled = [...products];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}
