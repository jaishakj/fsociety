import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Clock, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { SearchResultsSkeleton } from "@/components/feedback/Skeleton";
import { MOTION_EASE } from "@/components/motion/motionTokens";
import { useAllProducts, useCategories, useProducts } from "@/hooks/useProducts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatINR } from "@/lib/pricing";
import { intentToShopFilters, matchesProductAttributes, parseSearchIntent } from "@/lib/searchIntent";
import { toCleanSlug } from "@/lib/slugs";
import { usePreferencesStore } from "@/stores/preferencesStore";

const QUICK_SUGGESTIONS = [
  { label: "Mini & Maxi Dresses", query: "dress" },
  { label: "Banarasi Sarees", query: "saree" },
  { label: "Dresses under ₹2,000", query: "dress under 2000" },
  { label: "Camisoles & Tops", query: "camisole" },
];

export function ExpandingSearchPanel({
  active,
  onClose,
}: {
  active: boolean;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchError, setSearchError] = useState<string | null>(null);
  const [shakeSearch, setShakeSearch] = useState(false);
  const recentSearches = usePreferencesStore((state) => state.recentSearches);
  const addRecentSearch = usePreferencesStore((state) => state.addRecentSearch);
  const removeRecentSearch = usePreferencesStore((state) => state.removeRecentSearch);
  const clearRecentSearches = usePreferencesStore((state) => state.clearRecentSearches);
  const { data: categories } = useCategories();

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query), 240);
    return () => window.clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    if (active) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
    setQuery("");
    setDebouncedQuery("");
  }, [active]);

  const intent = useMemo(
    () => parseSearchIntent(debouncedQuery, categories ?? []),
    [categories, debouncedQuery],
  );
  const hasStructuredIntent =
    intent.tags.length > 0 &&
    (intent.maxPrice != null ||
      intent.minPrice != null ||
      Boolean(intent.categorySlug) ||
      intent.colorTokens.length > 0);
  const hasMultiWord = debouncedQuery.trim().split(/\s+/).filter(Boolean).length >= 2;

  const apiParams = useMemo(() => {
    if (debouncedQuery.trim().length <= 1) return {};
    if (hasStructuredIntent) {
      return {
        page_size: 40,
        category: intent.categorySlug,
        min_price: intent.minPrice,
        max_price: intent.maxPrice,
      };
    }
    return { q: debouncedQuery.trim(), page_size: 12 };
  }, [debouncedQuery, hasStructuredIntent, intent.categorySlug, intent.maxPrice, intent.minPrice]);

  const { data, isLoading } = useProducts(
    apiParams,
    active && debouncedQuery.trim().length > 1 && !hasMultiWord,
  );
  const { data: fullCatalog, isLoading: fullLoading } = useAllProducts(
    "newest",
    active && hasMultiWord,
  );

  const results = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (q.length <= 1) return [];
    const pool = hasMultiWord ? (fullCatalog?.items ?? []) : (data?.items ?? []);
    const words = q.split(/\s+/).filter(Boolean);

    const scoreItem = (name: string, desc: string, cat: string) => {
      const hay = `${name} ${cat} ${desc}`.toLowerCase();
      const nameL = name.toLowerCase();
      if (nameL.includes(q)) return 100;
      if (hay.includes(q)) return 75;
      if (words.length > 1 && words.every((w) => nameL.includes(w))) return 60;
      if (words.length > 1 && words.every((w) => hay.includes(w))) return 40;
      const hits = words.filter((w) => hay.includes(w)).length;
      return hits > 0 ? hits * 10 : 0;
    };

    const ranked = pool
      .map((item) => ({
        item,
        score: scoreItem(item.name, item.description ?? "", item.category.name),
      }))
      .filter((x) => (hasMultiWord ? x.score > 0 : true))
      .sort((a, b) => b.score - a.score);

    const base =
      hasStructuredIntent && !hasMultiWord
        ? ranked.filter((x) => matchesProductAttributes(x.item, { intent }))
        : ranked;

    return base.map((x) => x.item).slice(0, 6);
  }, [data?.items, debouncedQuery, fullCatalog?.items, hasMultiWord, hasStructuredIntent, intent]);

  const applyToShop = () => {
    addRecentSearch(query);
    const shopFilters = intentToShopFilters(intent);
    const params = new URLSearchParams();
    if (shopFilters.category) params.set("category", shopFilters.category);
    if (shopFilters.q && !hasStructuredIntent) params.set("q", shopFilters.q);
    else if (intent.colorTokens.length > 0) {
      params.set(
        "color",
        intent.tags
          .find((t) => ["Black", "Dark", "Red", "Green", "Blue", "Pink", "White"].includes(t))
          ?.toLowerCase() ?? "",
      );
    }
    if (shopFilters.min_price != null) params.set("min_price", String(shopFilters.min_price));
    if (shopFilters.max_price != null) params.set("max_price", String(shopFilters.max_price));
    if (intent.inStockOnly) params.set("in_stock", "1");
    onClose();
    navigate(`/shop?${params.toString()}`);
  };

  const staggerTransition = (idx: number) =>
    reduceMotion
      ? { duration: 0.01 }
      : { duration: 0.24, delay: Math.min(idx * 0.035, 0.28), ease: MOTION_EASE.moneyRoll };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6 pt-3 sm:px-6">
      <div
        className={`flex min-h-12 items-center gap-3 rounded-[4px] border bg-[var(--surface-card)] px-3.5 py-2 transition-colors focus-within:border-[#FF4D14] ${
          searchError ? "border-[#FF4D14]" : "border-[var(--fg-line-strong)]"
        } ${shakeSearch ? "field-shake" : ""}`}
      >
        <Search size={16} className="shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          aria-label="Search products"
          aria-invalid={Boolean(searchError)}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (searchError) setSearchError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (query.trim().length > 1) {
                applyToShop();
              } else {
                setSearchError("Enter at least 2 characters to search.");
                setShakeSearch(false);
                window.requestAnimationFrame(() => setShakeSearch(true));
                window.setTimeout(() => setShakeSearch(false), 320);
              }
            }
          }}
          placeholder="Search dresses, sarees, or 'dark dress under 2000'..."
          className="flex-1 bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[var(--fg-icon)] transition-colors hover:bg-[var(--surface-well)]"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {searchError ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-[var(--fg-accent)]">
          {searchError}
        </p>
      ) : null}

      {intent.tags.length > 0 && debouncedQuery.trim().length > 1 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
              Understood:
            </span>
            {intent.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-[4px] bg-[var(--color-signal-dim)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-accent)]"
              >
                {tag}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={applyToShop}
            className="inline-flex items-center gap-1 font-semibold text-[var(--fg)] underline decoration-[#FF4D14] underline-offset-4"
          >
            Open in Shop <ArrowUpRight size={13} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="mt-4 max-h-[55svh] overflow-y-auto pr-1" aria-busy={hasMultiWord ? fullLoading : isLoading}>
        <AnimatePresence mode="wait" initial={false}>
          {debouncedQuery.trim().length <= 1 ? (
            <motion.div
              key="idle"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduceMotion ? { duration: 0.01 } : { duration: 0.18, ease: MOTION_EASE.moneyRoll }}
              className="grid gap-5 sm:grid-cols-[1fr_1fr]"
            >
              <div>
                <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                  Popular searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_SUGGESTIONS.map((s, idx) => (
                    <motion.button
                      key={s.query}
                      type="button"
                      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={staggerTransition(idx)}
                      onClick={() => setQuery(s.query)}
                      className="min-h-9 rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[#FF4D14]"
                    >
                      {s.label}
                    </motion.button>
                  ))}
                </div>
              </div>

              {recentSearches.length > 0 ? (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                      Recent searches
                    </span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg-accent)]"
                    >
                      <Trash2 size={11} aria-hidden="true" /> Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((item, idx) => (
                      <motion.span
                        key={item}
                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={staggerTransition(idx)}
                        className="inline-flex min-h-9 items-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] pl-2.5 pr-1 text-xs text-[var(--fg)]"
                      >
                        <button
                          type="button"
                          onClick={() => setQuery(item)}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Clock size={11} className="text-[var(--fg-muted)]" aria-hidden="true" />
                          {item}
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${item} from search history`}
                          onClick={() => removeRecentSearch(item)}
                          className="ml-1 rounded-[4px] p-1 text-[var(--fg-muted)] hover:text-[var(--fg-accent)]"
                        >
                          <X size={11} aria-hidden="true" />
                        </button>
                      </motion.span>
                    ))}
                  </div>
                </div>
              ) : null}
            </motion.div>
          ) : (hasMultiWord ? fullLoading : isLoading) ? (
            <motion.div
              key="loading"
              role="status"
              initial={false}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.01 : 0.14 }}
            >
              <span className="sr-only">Searching products…</span>
              <SearchResultsSkeleton count={4} />
            </motion.div>
          ) : results.length === 0 ? (
            <motion.div
              key="empty"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.01 : 0.16 }}
              className="py-5 text-center text-sm text-[var(--fg-muted)]"
            >
              <p>No products match &ldquo;{debouncedQuery}&rdquo;.</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {QUICK_SUGGESTIONS.slice(0, 3).map((s) => (
                  <button
                    key={s.query}
                    type="button"
                    onClick={() => setQuery(s.query)}
                    className="min-h-9 rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--fg)] hover:border-[#FF4D14]"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.ul
              key="results"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.01 : 0.18 }}
              aria-label="Search results"
              className="grid gap-1 sm:grid-cols-2"
            >
              {results.map((product) => (
                <li key={product.id}>
                  <Link
                    to={`/product/${toCleanSlug(product.slug || product.name)}`}
                    state={{ productPreview: product }}
                    onClick={() => {
                      addRecentSearch(query);
                      onClose();
                    }}
                    className="flex min-h-16 items-center gap-3 rounded-[4px] p-2 transition-colors hover:bg-[var(--surface-well)]"
                  >
                    {product.images[0]?.url ? (
                      <img
                        src={product.images[0].url}
                        alt={product.name}
                        width={40}
                        height={48}
                        className="h-12 w-10 shrink-0 rounded-[4px] object-cover"
                      />
                    ) : (
                      <div className="h-12 w-10 shrink-0 rounded-[4px] bg-[var(--surface-well)]" />
                    )}
                    <span className="line-clamp-2 flex-1 text-sm font-medium text-[var(--fg)]">
                      {product.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--fg)]">
                      {formatINR(product.price)}
                    </span>
                  </Link>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
