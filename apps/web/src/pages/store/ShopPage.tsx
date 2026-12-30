import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { FilterRail, type ExtendedShopFilters } from "@/components/product/FilterRail";
import { ProductGrid } from "@/components/product/ProductGrid";
import { MotionNumber, MotionProgress } from "@/components/motion/MotionNumber";
import { ProductGridSkeleton } from "@/components/feedback/Skeleton";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useCategories, useAllProducts, useProducts } from "@/hooks/useProducts";
import { resolveCategorySlugAlias } from "@/lib/categoryLabels";
import { formatINR } from "@/lib/pricing";
import { matchesProductAttributes } from "@/lib/searchIntent";
import { toCleanSlug } from "@/lib/slugs";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore";
import type { ProductFilters } from "@/types/product";

function parseUrlFilters(params: URLSearchParams): ExtendedShopFilters {
  const sortParam = params.get("sort");
  const sort: ProductFilters["sort"] =
    sortParam === "price_asc" || sortParam === "price_desc" ? sortParam : "newest";
  const minRaw = params.get("min_price");
  const maxRaw = params.get("max_price");
  const pageRaw = Number(params.get("page") ?? "1");
  const sizeRaw = params.get("size")?.trim().toUpperCase();

  return {
    page: Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1,
    sort,
    category: params.get("category") ?? undefined,
    q: params.get("q") ?? undefined,
    min_price: minRaw && Number.isFinite(Number(minRaw)) ? Number(minRaw) : undefined,
    max_price: maxRaw && Number.isFinite(Number(maxRaw)) ? Number(maxRaw) : undefined,
    inStockOnly: params.get("in_stock") === "1",
    color: params.get("color") ?? undefined,
    size: sizeRaw || undefined,
  };
}

export default function ShopPage() {
  usePageMeta("Shop | FSOCIETY", "Browse dresses, sarees, tops, skirts, and accessories from FSOCIETY.", "/shop");

  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<ExtendedShopFilters>(() => parseUrlFilters(searchParams));
  const { data: categories } = useCategories();

  // Keep filters synchronized with URL changes and canonicalize legacy category slugs.
  useEffect(() => {
    const rawCat = searchParams.get("category")?.toLowerCase();
    const legacyCanonical: Record<string, string> = {
      electronics: "footwear",
      dresses: "innerwear",
    };
    if (rawCat && legacyCanonical[rawCat]) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("category", legacyCanonical[rawCat]);
      setSearchParams(nextParams, { replace: true });
      return;
    }
    setFilters(parseUrlFilters(searchParams));
  }, [searchParams, setSearchParams]);

  const updateFilters = (next: ExtendedShopFilters) => {
    setFilters(next);
    const params = new URLSearchParams();
    if (next.category) params.set("category", next.category);
    if (next.q) params.set("q", next.q);
    if (next.min_price != null) params.set("min_price", String(next.min_price));
    if (next.max_price != null) params.set("max_price", String(next.max_price));
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    if (next.inStockOnly) params.set("in_stock", "1");
    if (next.color) params.set("color", next.color);
    if (next.size) params.set("size", next.size);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    setSearchParams(params, { replace: true });
  };

  const resolvedCategory = useMemo(
    () => resolveCategorySlugAlias(filters.category, categories ?? []),
    [categories, filters.category],
  );

  const hasClientFilter = Boolean(filters.inStockOnly || filters.color || filters.size);
  const queryFilters: ProductFilters = {
    page: hasClientFilter ? 1 : filters.page,
    page_size: hasClientFilter ? 100 : 20,
    category: resolvedCategory,
    q: filters.q,
    min_price: filters.min_price,
    max_price: filters.max_price,
    sort: filters.sort,
  };

  const { data: products, isLoading, isFetching, isError, refetch } = useProducts(queryFilters, !hasClientFilter);
  const { data: fullCatalog, isLoading: fullLoading, isFetching: fullFetching } = useAllProducts(filters.sort ?? "newest");
  const recentViews = useRecentlyViewedStore((state) => state.items);

  // Exact per-category counts from the complete catalogue (matches HomePage tiles 1:1)
  const { categoryCounts, inStockTotal } = useMemo(() => {
    const map: Record<string, number> = fullCatalog ? { all: fullCatalog.total } : {};
    let inStock = 0;
    for (const item of fullCatalog?.items ?? []) {
      const slug = item.category.slug;
      map[slug] = (map[slug] ?? 0) + 1;
      if (item.stock > 0) inStock += 1;
    }
    return { categoryCounts: map, inStockTotal: inStock };
  }, [fullCatalog]);

  const activeLoading = hasClientFilter ? fullLoading || fullFetching : isLoading || isFetching;
  const activeData = hasClientFilter ? fullCatalog : products;

  const visibleItems = useMemo(() => {
    const source = hasClientFilter ? (fullCatalog?.items ?? []) : (products?.items ?? []);
    const filtered = hasClientFilter
      ? source.filter((item) => {
          if (resolvedCategory && item.category.slug !== resolvedCategory && item.category.slug !== filters.category) return false;
          if (filters.min_price != null && Number(item.price) < filters.min_price) return false;
          if (filters.max_price != null && Number(item.price) > filters.max_price) return false;
          if (filters.q && !`${item.name} ${item.description ?? ""} ${item.category.name}`.toLowerCase().includes(filters.q.toLowerCase())) return false;
          return matchesProductAttributes(item, {
            inStockOnly: filters.inStockOnly,
            color: filters.color,
            size: filters.size,
          });
        })
      : source;
    // Always sort out-of-stock pieces after in-stock within the current view
    return [...filtered].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
  }, [filters.category, filters.color, filters.inStockOnly, filters.max_price, filters.min_price, filters.q, filters.size, fullCatalog?.items, hasClientFilter, products?.items, resolvedCategory]);

  const totalCount = hasClientFilter ? visibleItems.length : (products?.total ?? 0);
  const showSkeleton = useDelayedLoading(activeLoading, 200);
  const page = filters.page ?? 1;
  const pageSize = products?.page_size ?? 20;
  const totalPages = hasClientFilter ? 1 : products ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1;

  return (
    <div className="relative py-10 pb-24">

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--fg)] sm:text-4xl">Shop</h1>
          <p className="mt-1.5 font-mono text-xs text-[var(--fg-muted)]">
            {activeData && !activeLoading ? (
              <>
                <MotionNumber value={totalCount} variant="stagger" grouping={false} /> {totalCount === 1 ? "result" : "results"}
                {!hasClientFilter && inStockTotal > 0 && !filters.category && !filters.q
                  ? ` · ${inStockTotal} in stock`
                  : ""}
                {filters.q ? ` for "${filters.q}"` : ""}
              </>
            ) : isError ? (
              ""
            ) : (
              <span role="status">Loading…</span>
            )}
          </p>
        </div>
        {filters.q ? (
          <button
            type="button"
            data-cursor
            onClick={() => updateFilters({ ...filters, q: undefined, page: 1 })}
            className="rounded-[6px] border border-[var(--fg-line-strong)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-well)]"
          >
            Clear search &ldquo;{filters.q}&rdquo;
          </button>
        ) : null}
      </div>

      <div className="relative z-10 mt-5">
        <FilterRail categories={categories ?? []} categoryCounts={categoryCounts} filters={filters} onChange={updateFilters} />
      </div>

      <div className="relative z-10 mt-7" aria-busy={activeLoading || undefined}>
        {isError && !activeData ? (
          <StateMessage
            title="Couldn't load products"
            description="Something went wrong reaching the store. Try again in a moment."
            action={
              <Button variant="outline" data-cursor onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        ) : showSkeleton ? (
          <ProductGridSkeleton count={8} className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" />
        ) : activeLoading ? (
          <div className="min-h-[420px]" aria-hidden="true" />
        ) : (
          <div>
            <ProductGrid products={visibleItems} />
            {totalPages > 1 ? (
              <div className="mt-10 flex flex-col items-center gap-3">
                <div className="w-full max-w-xs">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[var(--muted)]">
                    <span>
                      Showing {Math.min(page * pageSize, totalCount)} of {totalCount}
                    </span>
                    <span>
                      {page} / {totalPages}
                    </span>
                  </div>
                  <MotionProgress
                    progress={totalCount > 0 ? Math.min(1, (page * pageSize) / totalCount) : 1}
                    label="Catalog page progress"
                  />
                </div>
                <div className="flex items-center justify-center gap-4">
                  <button
                    data-cursor
                    disabled={page <= 1}
                    onClick={() => updateFilters({ ...filters, page: page - 1 })}
                    className="rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] px-4 py-2 text-sm text-[var(--ink)] transition-colors hover:border-[var(--ink-soft)] disabled:opacity-35"
                  >
                    Prev
                  </button>
                  <span className="font-mono text-xs text-[var(--muted)]">
                    Page <MotionNumber value={page} variant="odometer" grouping={false} /> of {totalPages}
                  </span>
                  <button
                    data-cursor
                    disabled={page >= totalPages}
                    onClick={() => updateFilters({ ...filters, page: page + 1 })}
                    className="rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] px-4 py-2 text-sm text-[var(--ink)] transition-colors hover:border-[var(--ink-soft)] disabled:opacity-35"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {recentViews.length > 0 ? (
        <section className="relative z-10 mt-16 border-t border-white/10 pt-10">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl text-[var(--color-paper)]">Recently viewed</h2>
            <span className="font-mono text-xs text-[var(--fg-muted)]">
              {recentViews.length}{" "}{recentViews.length === 1 ? "item" : "items"}
            </span>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {recentViews.slice(0, 8).map((item) => (
              <Link
                key={item.id}
                to={`/product/${toCleanSlug(item.slug || item.name)}`}
                data-cursor
                className="w-36 shrink-0 rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-2.5 transition-colors hover:border-[var(--ink-soft)]"
              >
                <div className="aspect-[3/4] overflow-hidden rounded-[4px] bg-[var(--paper-sunk)]">
                  {item.image ? (
                    <img src={item.image} alt={item.name} width={144} height={192} loading="lazy" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <p className="mt-2 line-clamp-1 text-xs text-[var(--ink)]">{item.name}</p>
                <p className="font-mono mt-0.5 text-[11px] font-semibold tabular-nums text-[var(--ink)]">
                  {formatINR(item.price)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
