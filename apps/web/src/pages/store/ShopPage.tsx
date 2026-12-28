import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { FilterRail, type ExtendedShopFilters } from "@/components/product/FilterRail";
import { ProductGrid } from "@/components/product/ProductGrid";
import { AnimatedNumber } from "@/components/feedback/AnimatedNumber";
import { ProductGridSkeleton } from "@/components/feedback/Skeleton";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useCategories, useProducts } from "@/hooks/useProducts";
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

  const { data: products, isLoading, isFetching, isError, refetch } = useProducts(queryFilters);
  const recentViews = useRecentlyViewedStore((state) => state.items);

  const visibleItems = useMemo(() => {
    const items = products?.items ?? [];
    if (!hasClientFilter) return items;
    return items.filter((item) =>
      matchesProductAttributes(item, {
        inStockOnly: filters.inStockOnly,
        color: filters.color,
        size: filters.size,
      }),
    );
  }, [filters.color, filters.inStockOnly, filters.size, hasClientFilter, products?.items]);

  const totalCount = hasClientFilter ? visibleItems.length : (products?.total ?? 0);
  const page = filters.page ?? 1;
  const pageSize = products?.page_size ?? 20;
  const totalPages = hasClientFilter ? 1 : products ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1;

  return (
    <div className="relative py-10 pb-24">

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-[var(--color-paper)]">Shop</h1>
          <p className="mt-2 text-sm text-[var(--color-steel)]">
            {products ? (
              <>
                <AnimatedNumber value={totalCount} /> {totalCount === 1 ? "result" : "results"} found
                {filters.q ? ` for "${filters.q}"` : ""}
              </>
            ) : isError ? (
              ""
            ) : (
              "Loading"
            )}
          </p>
        </div>
        {filters.q ? (
          <button
            type="button"
            data-cursor
            onClick={() => updateFilters({ ...filters, q: undefined, page: 1 })}
            className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-[var(--color-steel)] hover:text-[var(--color-paper)]"
          >
            Clear search &ldquo;{filters.q}&rdquo;
          </button>
        ) : null}
      </div>

      <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg-raised)] px-4 py-2 font-mono text-xs text-[var(--text-muted)]">
        <span>SEIICHI69 for ₹69 off ₹699+ · Free shipping over ₹1,999 · COD available</span>
      </div>

      <div className="relative z-10 mt-6">
        <FilterRail categories={categories ?? []} filters={filters} onChange={updateFilters} />
      </div>

      <div className="relative z-10 mt-8" aria-busy={isLoading || isFetching}>
        {isError && !products ? (
          <StateMessage
            title="Couldn't load products"
            description="Something went wrong reaching the store. Try again in a moment."
            action={
              <Button variant="outline" data-cursor onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        ) : isLoading && !products ? (
          <ProductGridSkeleton count={6} />
        ) : (
          <div className={isFetching ? "opacity-75 transition-opacity duration-150" : "transition-opacity duration-150"}>
            <ProductGrid products={visibleItems} />
            {totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-center gap-4">
                <button
                  data-cursor
                  disabled={page <= 1}
                  onClick={() => updateFilters({ ...filters, page: page - 1 })}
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
                  onClick={() => updateFilters({ ...filters, page: page + 1 })}
                  className="rounded-full border border-white/10 px-4 py-2 text-sm text-[var(--color-steel)] disabled:opacity-30"
                >
                  Next
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {recentViews.length > 0 ? (
        <section className="relative z-10 mt-16 border-t border-white/10 pt-10">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl text-[var(--color-paper)]">Recently viewed</h2>
            <span className="font-mono text-xs text-[var(--color-steel)]">
              {recentViews.length} {recentViews.length === 1 ? "item" : "items"}
            </span>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {recentViews.slice(0, 8).map((item) => (
              <Link
                key={item.id}
                to={`/product/${toCleanSlug(item.slug || item.name)}`}
                data-cursor
                className="w-36 shrink-0 rounded-2xl border border-white/10 bg-[var(--color-panel)] p-2.5 transition-colors hover:border-white/25"
              >
                <div className="aspect-[3/4] overflow-hidden rounded-xl bg-black/40">
                  {item.image ? (
                    <img src={item.image} alt={item.name} width={144} height={192} loading="lazy" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <p className="mt-2 line-clamp-1 text-xs text-[var(--color-paper)]">{item.name}</p>
                <p className="font-mono mt-0.5 text-[11px] text-[var(--color-signal)]">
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
