import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { ProductGridSkeleton } from "@/components/feedback/Skeleton";
import { DepthStackHero } from "@/components/hero/DepthStackHero";
import { ProductShowcaseSlider } from "@/components/home/ProductShowcaseSlider";
import { RevealBand, RevealBlock, RevealHeading, RevealMedia, ScrollParallax, SpecimenRule } from "@/components/motion/ScrollPrimitives";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { useAllProducts, useCategories } from "@/hooks/useProducts";
import { useDomains } from "@/features/reality/hooks/useReality";
import { formatCategoryLabel } from "@/lib/categoryLabels";
import { toCleanSlug } from "@/lib/slugs";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { rankPersonalizedProducts } from "@/lib/recommendations";
import { usePreferencesStore } from "@/stores/preferencesStore";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import type { Product } from "@/types/product";

const EMPTY_PRODUCTS: Product[] = [];
const RAIL_SIZE = 4;

/** Animated specimen rule that draws left-to-right once on scroll into view. */
function SectionRule() {
  return <SpecimenRule className="mb-8" />;
}

export default function HomePage() {
  usePageMeta("FSOCIETY | Dresses built to stand out", "Discover the latest FSOCIETY styles and shop the current collection.", "/");
  const { data, isLoading, isError, refetch } = useAllProducts("newest");
  const { data: categories, isLoading: categoriesLoading, isError: categoriesError } = useCategories();
  const { data: realityDomains } = useDomains();
  const reduceMotion = useReducedMotion();
  const coarse = useCoarsePointer();
  const [activeCatRow1, setActiveCatRow1] = useState<string | null>(null);
  const [activeCatRow2, setActiveCatRow2] = useState<string | null>(null);
  const products = data?.items ?? EMPTY_PRODUCTS;
  const inStockProducts = useMemo(() => products.filter((p) => p.stock > 0), [products]);

  const recentProducts = useRecentlyViewedStore((state) => state.items);
  const wishlistItems = useWishlistStore((state) => state.items);
  const styleProfile = usePreferencesStore((state) => state.styleProfile);
  const personalizationAllowed = usePreferencesStore((state) => state.consent.personalization || !state.consent.decided);

  // Reconciled category tiles derived from the COMPLETE catalogue (all pages)
  const categoryTiles = useMemo(() => {
    if (!categories?.length) return [];
    const bySlug = new Map<string, { count: number; image: string | null }>();
    for (const product of products) {
      const slug = product.category.slug;
      const existing = bySlug.get(slug) ?? { count: 0, image: null };
      existing.count += 1;
      // Prefer in-stock product photos for category tiles
      if (!existing.image && product.stock > 0 && product.images[0]?.url) {
        existing.image = product.images[0].url;
      }
      bySlug.set(slug, existing);
    }
    // Fallback if a category only has out-of-stock imagery
    for (const product of products) {
      const slug = product.category.slug;
      const existing = bySlug.get(slug);
      if (existing && !existing.image && product.images[0]?.url) {
        existing.image = product.images[0].url;
      }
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

  // "The Edit" — curated in-stock pieces (never out of stock)
  const theEdit = useMemo(() => {
    const preferredPatterns = [
      /red polka ruffle romper/i,
      /teal butterfly bow skirt/i,
      /navy ruffle halter maxi/i,
      /\b(satin|silk|velvet|co-ord|maxi|corset|ruffle)\b/i,
    ];
    const picked: Product[] = [];
    const seen = new Set<string>();
    for (const pattern of preferredPatterns) {
      for (const item of inStockProducts) {
        if (picked.length >= RAIL_SIZE) break;
        if (seen.has(item.id)) continue;
        if (pattern.test(`${item.name} ${item.description ?? ""}`)) {
          picked.push(item);
          seen.add(item.id);
        }
      }
    }
    return picked;
  }, [inStockProducts]);

  // "New Arrivals" — strictly in-stock, disjoint from "The Edit", led by Dresses (no innerwear lead)
  const newArrivals = useMemo(() => {
    const editIds = new Set(theEdit.map((p) => p.id));
    const eligible = inStockProducts.filter(
      (p) => !editIds.has(p.id) && !isExcludedClothingCategory(p.category.name, p.category.slug),
    );
    const dressesFirst = eligible.filter((p) => /dress/i.test(`${p.category.name} ${p.category.slug}`));
    const others = eligible.filter((p) => !/dress/i.test(`${p.category.name} ${p.category.slug}`));
    return [...dressesFirst, ...others].slice(0, RAIL_SIZE);
  }, [inStockProducts, theEdit]);

  // "Saree Edit" — strictly in-stock sarees
  const sareeProducts = useMemo(
    () => inStockProducts.filter((product) => isSareeCategory(product.category.name, product.category.slug)),
    [inStockProducts],
  );
  const sareeCategory = categories?.find((category) => isSareeCategory(category.name, category.slug)) ?? sareeProducts[0]?.category;

  const personalizedPicks = useMemo(() => {
    if (!personalizationAllowed) return [];
    const exclude = new Set([...theEdit.map((p) => p.id), ...newArrivals.map((p) => p.id)]);
    return rankPersonalizedProducts(
      inStockProducts,
      { recentProducts, wishlistItems, styleProfile },
      exclude,
      RAIL_SIZE,
    );
  }, [inStockProducts, newArrivals, personalizationAllowed, recentProducts, styleProfile, theEdit, wishlistItems]);

  // Clothing edit carousel — strictly in-stock clothing pieces (excluding footwear/innerwear)
  const dressProducts = useMemo(() => {
    const reservedIds = new Set([...theEdit.map((p) => p.id), ...newArrivals.map((p) => p.id)]);
    return inStockProducts.filter(
      (product) =>
        !reservedIds.has(product.id) &&
        !isSareeCategory(product.category.name, product.category.slug) &&
        !isExcludedClothingCategory(product.category.name, product.category.slug),
    );
  }, [inStockProducts, newArrivals, theEdit]);

  const [sareesForVisit, setSareesForVisit] = useState<Product[]>([]);
  const [dressesForVisit, setDressesForVisit] = useState<Product[]>([]);

  useEffect(() => {
    setSareesForVisit(chooseVisitRecommendations(sareeProducts, "fsociety.home.sarees", RAIL_SIZE));
  }, [sareeProducts]);

  useEffect(() => {
    setDressesForVisit(chooseVisitRecommendations(dressProducts, "fsociety.home.dresses", dressProducts.length));
  }, [dressProducts]);

  // Editorial feature — pick a saree or dress NOT shown in any other homepage rail (zero duplicates!)
  const editorialProduct = useMemo(() => {
    const shownIds = new Set([
      ...theEdit.map((p) => p.id),
      ...newArrivals.map((p) => p.id),
      ...sareesForVisit.map((p) => p.id),
    ]);
    return (
      sareeProducts.find((p) => !shownIds.has(p.id) && Boolean(p.images[0]?.url)) ??
      inStockProducts.find(
        (p) =>
          !shownIds.has(p.id) &&
          !isExcludedClothingCategory(p.category.name, p.category.slug) &&
          Boolean(p.images[0]?.url),
      ) ??
      null
    );
  }, [inStockProducts, newArrivals, sareeProducts, sareesForVisit, theEdit]);

  const catalogLoaded = Boolean(data && !isLoading);
  const pieceCount = products.length;
  const dressCount = categoryTiles.find((t) => t.slug === "dress")?.count ?? 0;

  return (
    <div className="relative pb-8">
      <DepthStackHero
        eyebrow="New collection · Chennai"
        title="Dresses that"
        italicAccent="hit hard."
        subtitle="48-hour dispatch from Chennai · 7-day easy returns · COD available · Free shipping over ₹1,999."
        imageUrl="/hero-model.png"
        imageAlt="FSOCIETY interactive mascot"
        featuredProduct={newArrivals[0] ?? inStockProducts[0] ?? null}
        cta={{ label: "Shop dresses", to: "/shop?category=dress" }}
        secondaryCta={{ label: "Browse all styles", to: "/shop" }}
        offerCode="SEIICHI69"
        offerSummary="₹69 off ₹699+ · Tap to copy"
        specs={[
          { label: "Dresses", value: catalogLoaded && dressCount > 0 ? String(dressCount) : "—" },
          { label: "In stock", value: catalogLoaded ? String(inStockProducts.length) : "—" },
          { label: "Total", value: catalogLoaded ? String(pieceCount) : "—" },
          { label: "Reality topics", value: realityDomains?.length ? String(realityDomains.length) : "—" },
        ]}
      />

      {/* 01 / Categories — balanced 4-column desktop grid, real counts summing to catalogue total */}
      <section className="relative z-10 mt-14 sm:mt-16">
        <SectionRule />
        <div className="mb-6 flex items-end justify-between gap-4">
          <RevealHeading>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
              01 / Categories
            </p>
            <h2 className="mt-1.5 font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-[-0.025em] text-[var(--fg)]">
              Shop by <em>category</em>
            </h2>
          </RevealHeading>
          <Link
            to="/shop"
            className="link-sweep shrink-0 whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.1em] text-[var(--fg-soft)] hover:text-[var(--fg-accent)]"
          >
            All styles ↗
          </Link>
        </div>
        {categoryTiles.length ? (
          <div className="space-y-3 sm:space-y-4">
            {[categoryTiles.slice(0, 4), categoryTiles.slice(4, 8)]
              .filter((row) => row.length > 0)
              .map((row, rowIdx) => {
                const activeId = rowIdx === 0 ? activeCatRow1 : activeCatRow2;
                const setActiveId = rowIdx === 0 ? setActiveCatRow1 : setActiveCatRow2;
                return (
                  <RevealBlock key={rowIdx} delay={rowIdx * 0.08} y={28}>
                  <div
                    onMouseLeave={() => setActiveId(null)}
                    className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 sm:gap-4 lg:overflow-visible lg:pb-0"
                  >
                    {row.map((tile) => {
                      const isActive = !coarse && !reduceMotion && activeId === tile.id;
                      const isSiblingShrunk =
                        !coarse && !reduceMotion && activeId !== null && activeId !== tile.id;
                      return (
                        <Link
                          key={tile.id}
                          to={`/shop?category=${encodeURIComponent(tile.slug)}`}
                          onMouseEnter={() => {
                            if (!coarse && !reduceMotion) setActiveId(tile.id);
                          }}
                          onFocus={() => {
                            if (!coarse && !reduceMotion) setActiveId(tile.id);
                          }}
                          onBlur={() => setActiveId(null)}
                          className={`group flex w-[44vw] min-w-[156px] shrink-0 snap-start flex-col overflow-hidden rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] transition-[flex-grow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--fg-line-strong)] lg:w-auto lg:min-w-0 lg:shrink lg:basis-0 ${
                            isActive
                              ? "lg:flex-[2]"
                              : isSiblingShrunk
                                ? "lg:flex-[0.67]"
                                : "lg:flex-1"
                          }`}
                        >
                          <div className="relative h-[220px] w-full overflow-hidden bg-[var(--surface-well)] sm:h-[270px] lg:h-[310px]">
                            {tile.image ? (
                              <img
                                src={tile.image}
                                alt={tile.name}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                              />
                            ) : null}
                          </div>
                          <div className="flex w-full items-center justify-between gap-2 bg-[#171512] px-3.5 py-2.5 text-[#F0EDE1]">
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-semibold leading-tight">
                                {tile.name}
                              </h3>
                              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#D9D2C2]">
                                {tile.count} {tile.count === 1 ? "piece" : "pieces"}
                              </p>
                            </div>
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-white/25 text-[#F0EDE1] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                              <ArrowUpRight size={13} aria-hidden="true" />
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                  </RevealBlock>
                );
              })}
          </div>
        ) : (
          <p className="text-sm text-[var(--fg-muted)]">
            {categoriesLoading
              ? "Loading categories…"
              : categoriesError
                ? "Categories are temporarily unavailable."
                : "Categories will appear here as the collection grows."}
          </p>
        )}
      </section>

      {/* 02 / The Edit — strictly in-stock */}
      {theEdit.length > 0 ? (
        <section className="relative z-10 mt-16">
          <SectionRule />
          <div className="mb-6 flex items-end justify-between gap-4">
            <RevealHeading>
              <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
                02 / Curated
              </p>
              <h2 className="mt-1.5 font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-[-0.025em] text-[var(--fg)]">
                The <em>edit</em>
              </h2>
            </RevealHeading>
            <Link
              to="/shop?in_stock=1"
              className="link-sweep shrink-0 whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.1em] text-[var(--fg-soft)] hover:text-[var(--fg-accent)]"
            >
              View all ↗
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {theEdit.map((product, idx) => (
              <RevealBlock key={product.id} delay={idx * 0.06}>
                <ProductCard product={product} specimenIndex={idx + 1} />
              </RevealBlock>
            ))}
          </div>
        </section>
      ) : null}

      {/* 03 / New arrivals — strictly in-stock, zero overlap with The Edit */}
      <section className="relative z-10 mt-16">
        <SectionRule />
        <div className="mb-6 flex items-end justify-between gap-4">
          <RevealHeading>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
              03 / Fresh drop
            </p>
            <h2 className="mt-1.5 font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-[-0.025em] text-[var(--fg)]">
              New <em>arrivals</em>
            </h2>
          </RevealHeading>
          <Link
            to="/shop"
            className="link-sweep shrink-0 whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.1em] text-[var(--fg-soft)] hover:text-[var(--fg-accent)]"
          >
            View all ↗
          </Link>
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
              <StateMessage
                title="Couldn't load new arrivals"
                action={
                  <Button variant="outline" data-cursor onClick={() => refetch()}>
                    Retry
                  </Button>
                }
              />
            </motion.div>
          ) : isLoading ? (
            <motion.div key="loading" initial={false} exit={{ opacity: 0 }}>
              <ProductGridSkeleton
                count={4}
                className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
              />
            </motion.div>
          ) : newArrivals.length === 0 ? (
            <p key="empty" className="text-sm text-[var(--fg-muted)]">
              New pieces will appear here as they arrive.
            </p>
          ) : (
            <motion.div
              key="content"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.24 }}
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
            >
              {newArrivals.map((product, idx) => (
                <RevealBlock key={product.id} delay={idx * 0.06}>
                  <ProductCard product={product} specimenIndex={idx + 1} />
                </RevealBlock>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Saree Edit — strictly in-stock sarees */}
      {sareeCategory && sareesForVisit.length > 0 ? (
        <ProductSection
          eyebrow="04 / Saree edit"
          title={<>Timeless drapes. <em>Contemporary attitude.</em></>}
          products={sareesForVisit}
          href={`/shop?category=${encodeURIComponent(sareeCategory.slug)}`}
          linkLabel="View sarees"
        />
      ) : null}

      {personalizedPicks.length > 0 ? (
        <ProductSection
          eyebrow="Picked for you"
          title="Tailored to your style"
          products={personalizedPicks}
          href="/settings"
          linkLabel="Style profile"
        />
      ) : null}

      {/* Expanding fluid showcase slider — strictly in-stock */}
      {dressesForVisit.length > 0 ? (
        <ProductShowcaseSlider
          eyebrow="05 / Silhouette slider"
          title="The clothing edit"
          subtitle="Move your cursor to glide across silhouettes or tap any piece to expand."
          products={dressesForVisit}
          href="/shop"
          linkLabel="Browse all styles"
        />
      ) : null}

      {/* 06 / Single deliberate full-bleed Ink editorial band (Paper → Ink → Paper → Ink rhythm) */}
      {editorialProduct?.images[0]?.url ? (
        <RevealBand className="relative z-10 mt-16 mx-[calc(50%-50vw)] w-screen">
        <section className="surface-ink border-y border-[var(--ink-line)] py-12 sm:py-16">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 md:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="relative aspect-[4/5] max-h-[500px] w-full overflow-hidden rounded-[4px] border border-[var(--ink-line)] bg-[#211e19] md:aspect-auto md:h-[440px]">
              <ScrollParallax offset={28} className="h-[114%] -mt-[7%] w-full">
                <RevealMedia className="h-full w-full">
                  <img
                    src={editorialProduct.images[0].url}
                    alt={editorialProduct.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-top"
                  />
                </RevealMedia>
              </ScrollParallax>
            </div>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 right-0 hidden select-none font-display text-8xl font-semibold italic leading-none text-white/[0.06] sm:block"
              >
                06
              </span>
              <RevealHeading>
                <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#FF4D14]">
                  06 / Editorial feature
                </p>
                <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.02] tracking-[-0.025em] text-[#F0EDE1]">
                  {editorialProduct.name}
                </h2>
              </RevealHeading>
              <RevealBlock delay={0.1}>
                <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-[#D9D2C2] sm:text-base">
                  Dispatched from Chennai within 48 hours with 7-day returns on unworn pieces and transparent upfront totals.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <Link to={`/product/${toCleanSlug(editorialProduct.slug || editorialProduct.name)}`}>
                    <Button variant="heat" className="gap-1.5 rounded-[4px]">
                      <span>View piece</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Button>
                  </Link>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#F0EDE1]">
                    ₹{Math.round(Number(editorialProduct.price)).toLocaleString("en-IN")}
                  </span>
                </div>
              </RevealBlock>
            </div>
          </div>
        </section>
        </RevealBand>
      ) : null}

      {/* 07 / Built in Chennai — calm surface band before Ink footer */}
      <RevealBlock y={30} className="relative z-10 mt-16">
      <section className="grid gap-6 rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-6 sm:p-8 md:grid-cols-[1.3fr_auto] md:items-center">
        <RevealHeading>
          <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
            07 / Built in Chennai
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.025em] text-[var(--fg)]">
            48-hour dispatch, 7-day <em>returns.</em>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--fg-soft)]">
            Every order ships from Chennai (13.08°N 80.27°E) with pincode delivery estimates, body-anatomy sizing, free shipping over ₹1,999 after discounts, and Cash on Delivery (+₹49).
          </p>
        </RevealHeading>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/about"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[4px] border border-[var(--fg-line-strong)] bg-transparent px-4 text-xs font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--surface-well)]"
          >
            Our story <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[4px] bg-[var(--inverse-bg)] px-4 text-xs font-semibold text-[var(--inverse-text)] transition-opacity hover:opacity-90"
          >
            Contact support
          </Link>
        </div>
      </section>
      </RevealBlock>
    </div>
  );
}

function ProductSection({
  eyebrow,
  title,
  products,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: ReactNode;
  products: Product[];
  href: string;
  linkLabel: string;
}) {
  return (
    <section className="relative z-10 mt-16">
      <SectionRule />
      <div className="mb-6 flex items-end justify-between gap-4">
        <RevealHeading>
          <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
            {eyebrow}
          </p>
          <h2 className="mt-1.5 font-display text-[clamp(1.75rem,3.2vw,2.75rem)] font-semibold tracking-[-0.025em] text-[var(--fg)]">
            {title}
          </h2>
        </RevealHeading>
        <Link
          to={href}
          className="link-sweep shrink-0 whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.1em] text-[var(--fg-soft)] hover:text-[var(--fg-accent)]"
        >
          {linkLabel} ↗
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {products.map((product, idx) => (
          <RevealBlock key={product.id} delay={idx * 0.06}>
            <ProductCard product={product} />
          </RevealBlock>
        ))}
      </div>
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
    // Ignore storage errors.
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
    // Ignore storage errors.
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
