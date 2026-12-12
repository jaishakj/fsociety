import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { FilterRail } from "@/components/product/FilterRail";
import { ProductGrid } from "@/components/product/ProductGrid";
import { AnimatedNumber } from "@/components/feedback/AnimatedNumber";
import { ProductGridSkeleton } from "@/components/feedback/Skeleton";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCategories, useProducts } from "@/hooks/useProducts";
import type { ProductFilters } from "@/types/product";

export default function ShopPage() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState<ProductFilters>(() => ({
    page: 1,
    sort: "newest",
    category: searchParams.get("category") ?? undefined,
  }));
  const { data: categories } = useCategories();
  const { data: products, isLoading, isError, refetch } = useProducts(filters);
  const reduceMotion = useReducedMotion();

  const page = filters.page ?? 1;
  const pageSize = products?.page_size ?? 20;
  const totalPages = products ? Math.max(1, Math.ceil(products.total / pageSize)) : 1;

  return (
    <div className="relative py-10 pb-24">
      <AmbientGlow />

      <h1 className="relative z-10 font-display text-4xl text-[var(--color-paper)]">Shop</h1>
      <p className="relative z-10 mt-2 text-sm text-[var(--color-steel)]">
        {products ? (
          <>
            <AnimatedNumber value={products.total} /> results found
          </>
        ) : isError ? (
          ""
        ) : (
          "Loading"
        )}
      </p>

      <div className="relative z-10 mt-6">
        <FilterRail categories={categories ?? []} filters={filters} onChange={setFilters} />
      </div>

      <div className="relative z-10 mt-8" aria-busy={isLoading}>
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
                title="Couldn't load products"
                description="Something went wrong reaching the store. Try again in a moment."
                action={
                  <Button variant="outline" data-cursor onClick={() => refetch()}>
                    Retry
                  </Button>
                }
              />
            </motion.div>
          ) : isLoading ? (
            <motion.div
              key="loading"
              initial={false}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.16 }}
            >
              <ProductGridSkeleton count={6} />
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.28 }}
            >
              <ProductGrid products={products?.items ?? []} />
              {totalPages > 1 ? (
                <div className="mt-10 flex items-center justify-center gap-4">
                  <button
                    data-cursor
                    disabled={page <= 1}
                    onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}
                    className="rounded-full border border-white/10 px-4 py-2 text-sm text-[var(--color-steel)] disabled:opacity-30"
                  >
                    Prev
                  </button>
                  <span className="text-sm text-[var(--color-steel)]">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    data-cursor
                    disabled={page >= totalPages}
                    onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}
                    className="rounded-full border border-white/10 px-4 py-2 text-sm text-[var(--color-steel)] disabled:opacity-30"
                  >
                    Next
                  </button>
                </div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
