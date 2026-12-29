import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Clock, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { SearchResultsSkeleton } from "@/components/feedback/Skeleton";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import { useAllProducts, useCategories, useProducts } from "@/hooks/useProducts";
import { formatINR } from "@/lib/pricing";
import { intentToShopFilters, matchesProductAttributes, parseSearchIntent } from "@/lib/searchIntent";
import { toCleanSlug } from "@/lib/slugs";
import { usePreferencesStore } from "@/stores/preferencesStore";
import { useSearchStore } from "@/stores/searchStore";

const QUICK_SUGGESTIONS = [
  { label: "Mini & Maxi Dresses", query: "dress" },
  { label: "Banarasi Sarees", query: "saree" },
  { label: "Dresses under ₹2,000", query: "dress under 2000" },
  { label: "Camisoles & Tops", query: "camisole" },
];

export function SearchModal() {
  const isOpen = useSearchStore((state) => state.isOpen);
  const close = useSearchStore((state) => state.close);
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const recentSearches = usePreferencesStore((state) => state.recentSearches);
  const addRecentSearch = usePreferencesStore((state) => state.addRecentSearch);
  const removeRecentSearch = usePreferencesStore((state) => state.removeRecentSearch);
  const clearRecentSearches = usePreferencesStore((state) => state.clearRecentSearches);
  const { data: categories } = useCategories();

  const dialogRef = useDialogFocusRestore<HTMLDivElement>(isOpen);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), 260);
    return () => clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    if (!isOpen) setQuery("");
  }, [isOpen]);

  // Ensure search modal closes and unmounts immediately on route changes
  useEffect(() => {
    close();
  }, [close, location.pathname, location.search]);

  const intent = useMemo(
    () => parseSearchIntent(debouncedQuery, categories ?? []),
    [categories, debouncedQuery],
  );
  const hasStructuredIntent = intent.tags.length > 0 && (intent.maxPrice != null || intent.minPrice != null || Boolean(intent.categorySlug) || intent.colorTokens.length > 0);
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

  const { data, isLoading } = useProducts(apiParams, isOpen && debouncedQuery.trim().length > 1 && !hasMultiWord);
  const { data: fullCatalog, isLoading: fullLoading } = useAllProducts("newest", isOpen && hasMultiWord);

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

    const base = hasStructuredIntent && !hasMultiWord
      ? ranked.filter((x) => matchesProductAttributes(x.item, { intent }))
      : ranked;

    return base.map((x) => x.item).slice(0, 8);
  }, [data?.items, debouncedQuery, fullCatalog?.items, hasMultiWord, hasStructuredIntent, intent]);

  const applyToShop = () => {
    addRecentSearch(query);
    const shopFilters = intentToShopFilters(intent);
    const params = new URLSearchParams();
    if (shopFilters.category) params.set("category", shopFilters.category);
    if (shopFilters.q && !hasStructuredIntent) params.set("q", shopFilters.q);
    else if (intent.colorTokens.length > 0) params.set("color", intent.tags.find((t) => ["Black", "Dark", "Red", "Green", "Blue", "Pink", "White"].includes(t))?.toLowerCase() ?? "");
    if (shopFilters.min_price != null) params.set("min_price", String(shopFilters.min_price));
    if (shopFilters.max_price != null) params.set("max_price", String(shopFilters.max_price));
    if (intent.inStockOnly) params.set("in_stock", "1");
    close();
    navigate(`/shop?${params.toString()}`);
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="search-backdrop"
          className="mono-backdrop fixed inset-0 z-[997]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduceMotion ? { duration: 0.12 } : undefined}
          onClick={close}
        />
      ) : null}
      {isOpen ? (
        <motion.div
          key="search-dialog"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Search products"
          onKeyDown={(event) => handleDialogKeyDown(event, close)}
          className="mono-surface-modal fixed inset-x-4 top-20 z-[998] mx-auto max-h-[calc(100dvh-6rem)] max-w-xl overflow-y-auto rounded-[4px] p-4 sm:p-5"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
          transition={reduceMotion ? { duration: 0.12 } : { type: "spring", bounce: 0, duration: 0.3 }}
        >
          <div className="flex min-h-12 items-center gap-3 rounded-[6px] border border-[var(--fg-line-strong)] bg-[var(--surface-bg)] px-3.5 py-2 transition-colors focus-within:border-[#FF4D14]">
            <Search size={16} className="shrink-0 text-[var(--fg-muted)]" />
            <input
              type="search"
              aria-label="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && query.trim().length > 1) {
                  e.preventDefault();
                  applyToShop();
                }
              }}
              placeholder="Search dresses, sarees, or 'dark dress under 2000'..."
              className="flex-1 bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
            />
            <button
              type="button"
              data-cursor
              onClick={close}
              aria-label="Close search"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[var(--fg-icon)] hover:bg-[var(--surface-well)]"
            >
              <X size={16} />
            </button>
          </div>

          {intent.tags.length > 0 && debouncedQuery.trim().length > 1 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">Understood:</span>
                {intent.tags.map((tag) => (
                  <span key={tag} className="rounded-[4px] bg-[var(--orange-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--orange-deep)]">
                    {tag}
                  </span>
                ))}
              </div>
              <button
                type="button"
                data-cursor
                onClick={applyToShop}
                className="inline-flex items-center gap-1 font-medium text-[var(--color-paper)] underline underline-offset-4"
              >
                Open in Shop <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <div className="mt-4" aria-busy={hasMultiWord ? fullLoading : isLoading}>
            <AnimatePresence mode="wait" initial={false}>
              {debouncedQuery.trim().length <= 1 ? (
                <motion.div
                  key="idle"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0.1 : 0.15 }}
                  className="space-y-4 py-2"
                >
                  {recentSearches.length > 0 ? (
                    <div>
                      <div className="mb-2 flex items-center justify-between px-1">
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-steel)]">
                          Recent searches
                        </span>
                        <button
                          type="button"
                          data-cursor
                          onClick={clearRecentSearches}
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--color-steel)] hover:text-[var(--color-signal)]"
                        >
                          <Trash2 size={11} aria-hidden="true" /> Clear
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recentSearches.map((item) => (
                          <span key={item} className="inline-flex items-center rounded-full border border-white/10 bg-[var(--color-void)] pl-3 pr-1.5 py-1 text-xs text-[var(--color-paper)]">
                            <button type="button" data-cursor onClick={() => setQuery(item)} className="inline-flex items-center gap-1.5">
                              <Clock size={11} className="text-[var(--color-steel)]" aria-hidden="true" />
                              {item}
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${item} from search history`}
                              onClick={() => removeRecentSearch(item)}
                              className="ml-1 rounded-full p-1 text-[var(--color-steel)] hover:text-[var(--color-signal)]"
                            >
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div>
                    <p className="mb-2 px-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-steel)]">
                      Try searching
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_SUGGESTIONS.map((s) => (
                        <button
                          key={s.query}
                          type="button"
                          data-cursor
                          onClick={() => setQuery(s.query)}
                          className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-[var(--color-steel)] transition-colors hover:border-white/25 hover:text-[var(--color-paper)]"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ) : (hasMultiWord ? fullLoading : isLoading) ? (
                <motion.div
                  key="loading"
                  role="status"
                  initial={false}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0.1 : 0.14 }}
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
                  transition={{ duration: reduceMotion ? 0.1 : 0.18 }}
                  className="py-5 text-center text-sm text-[var(--color-steel)]"
                >
                  <p>No products match &ldquo;{debouncedQuery}&rdquo;.</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {QUICK_SUGGESTIONS.slice(0, 3).map((s) => (
                      <button
                        key={s.query}
                        type="button"
                        data-cursor
                        onClick={() => setQuery(s.query)}
                        className="rounded-full border border-white/10 px-3 py-1 text-xs text-[var(--color-paper)] hover:border-[var(--color-signal)]"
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
                  transition={{ duration: reduceMotion ? 0.1 : 0.2 }}
                  aria-label="Search results"
                  className="space-y-1"
                >
                  {results.map((product) => (
                    <li key={product.id}>
                      <Link
                        to={`/product/${toCleanSlug(product.slug || product.name)}`}
                        state={{ productPreview: product }}
                        data-cursor
                        onClick={() => {
                          addRecentSearch(query);
                          close();
                        }}
                        className="flex min-h-16 items-center gap-3 rounded-[6px] p-2 transition-colors hover:bg-[var(--surface-well)]"
                      >
                        {product.images[0]?.url ? (
                          <img
                            src={product.images[0].url}
                            alt={product.name}
                            width={40}
                            height={48}
                            className="h-12 w-10 rounded-[4px] object-cover"
                          />
                        ) : (
                          <div className="h-12 w-10 rounded-[4px] bg-[var(--surface-well)]" />
                        )}
                        <span className="flex-1 text-sm font-medium text-[var(--fg)]">{product.name}</span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--fg)]">
                          {formatINR(product.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
