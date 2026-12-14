import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useProducts } from "@/hooks/useProducts";
import { useSearchStore } from "@/stores/searchStore";
import { SearchResultsSkeleton } from "@/components/feedback/Skeleton";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";

export function SearchModal() {
  const isOpen = useSearchStore((state) => state.isOpen);
  const close = useSearchStore((state) => state.close);
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const dialogRef = useDialogFocusRestore<HTMLDivElement>(isOpen);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    if (!isOpen) setQuery("");
  }, [isOpen]);

  const { data, isLoading } = useProducts(
    debouncedQuery.length > 1 ? { q: debouncedQuery, page_size: 8 } : {},
  );
  const results = debouncedQuery.length > 1 ? (data?.items ?? []) : [];

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="search-backdrop"
          className="fixed inset-0 z-[997] bg-black/60"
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
            className="fixed inset-x-4 top-20 z-[998] mx-auto max-h-[calc(100dvh-6rem)] max-w-xl overflow-y-auto rounded-3xl border border-white/10 bg-[var(--color-panel)] p-4"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            transition={reduceMotion ? { duration: 0.12 } : { type: "spring", bounce: 0, duration: 0.3 }}
          >
            <div className="flex min-h-14 items-center gap-3 rounded-full border border-white/10 bg-[var(--color-void)] px-4 py-2 transition-colors focus-within:border-[var(--color-signal)] focus-within:ring-1 focus-within:ring-[var(--color-signal)]/50">
              <Search size={18} className="text-[var(--color-steel)]" />
              <input
                type="search"
                aria-label="Search products"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products..."
                className="flex-1 bg-transparent text-sm text-[var(--color-paper)] placeholder:text-[var(--color-steel)] focus:outline-none"
              />
              <button type="button" data-cursor onClick={close} aria-label="Close search" className="flex min-h-12 min-w-12 items-center justify-center rounded-full hover:bg-white/5">
                <X size={18} className="text-[var(--color-steel)]" />
              </button>
            </div>

            <div className="mt-4" aria-busy={isLoading}>
              <AnimatePresence mode="wait" initial={false}>
                {debouncedQuery.length <= 1 ? (
                  <motion.p
                    key="idle"
                    initial={reduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0.1 : 0.15 }}
                    className="py-6 text-center text-sm text-[var(--color-steel)]"
                  >
                    Type at least 2 characters to search.
                  </motion.p>
                ) : isLoading ? (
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
                  <motion.p
                    key="empty"
                    initial={reduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0.1 : 0.18 }}
                    className="py-6 text-center text-sm text-[var(--color-steel)]"
                  >
                    No products match &ldquo;{debouncedQuery}&rdquo;.
                  </motion.p>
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
                          to={`/product/${product.slug}`}
                          data-cursor
                          onClick={close}
                          className="flex min-h-16 items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/5"
                        >
                          {product.images[0]?.url ? (
                            <img
                              src={product.images[0].url}
                              alt={product.name}
                              className="h-12 w-10 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="h-12 w-10 rounded-lg bg-black/40" />
                          )}
                          <span className="flex-1 text-sm text-[var(--color-paper)]">{product.name}</span>
                          <span className="font-mono text-xs text-[var(--color-signal)]">
                            {product.currency} {product.price}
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
