import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { filterStorefrontProductList, isValidStorefrontProduct } from "@/lib/productGuards";
import { toCleanSlug } from "@/lib/slugs";
import type { Category, Product, ProductFilters, ProductListResponse } from "@/types/product";

export function useProducts(filters: ProductFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: async () => {
      const { data } = await api.get<ProductListResponse>("/products", { params: filters });
      return filterStorefrontProductList(data);
    },
    staleTime: 60_000,
    enabled,
  });
}

/**
 * Fetches every published storefront product across all API pages so
 * hero piece counts, category tile counts, and homepage rails stay
 * 100% reconciled with shop filters and pagination totals.
 */
export function useAllProducts(sort: ProductFilters["sort"] = "newest", enabled = true) {
  return useQuery({
    queryKey: ["products", "all", sort],
    queryFn: async (): Promise<ProductListResponse> => {
      const pageSize = 100;
      const firstRaw = await api.get<ProductListResponse>("/products", {
        params: { page: 1, page_size: pageSize, sort },
      });
      const first = filterStorefrontProductList(firstRaw.data);
      const total = firstRaw.data.total ?? first.items.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const allItems: Product[] = [...first.items];

      if (totalPages > 1) {
        const rest = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, i) =>
            api
              .get<ProductListResponse>("/products", {
                params: { page: i + 2, page_size: pageSize, sort },
              })
              .then((res) => filterStorefrontProductList(res.data).items),
          ),
        );
        for (const chunk of rest) allItems.push(...chunk);
      }

      const seen = new Set<string>();
      const deduped = allItems.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });

      return {
        items: deduped,
        total: deduped.length,
        page: 1,
        page_size: deduped.length,
      };
    },
    staleTime: 60_000,
    enabled,
  });
}

export function useProduct(slug: string | undefined, initialPreview?: Product) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      if (!slug) throw new Error("Missing product slug");
      try {
        const { data } = await api.get<Product>(`/products/${encodeURIComponent(slug)}`);
        if (!isValidStorefrontProduct(data)) {
          throw new Error("Product unavailable");
        }
        return data;
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status !== 404) throw err;

        const normalizedTarget = toCleanSlug(slug);
        const { data: catalog } = await api.get<ProductListResponse>("/products", {
          params: { page: 1, page_size: 100 },
        });
        const match = filterStorefrontProductList(catalog).items.find(
          (item) => toCleanSlug(item.slug) === normalizedTarget || toCleanSlug(item.name) === normalizedTarget,
        );
        if (!match) throw err;
        return match;
      }
    },
    initialData: () => {
      if (!initialPreview || !slug) return undefined;
      return toCleanSlug(initialPreview.slug) === toCleanSlug(slug) && isValidStorefrontProduct(initialPreview)
        ? initialPreview
        : undefined;
    },
    staleTime: 60_000,
    enabled: Boolean(slug),
  });
}

export function useCategories(nonEmpty = true) {
  return useQuery({
    queryKey: ["categories", nonEmpty],
    queryFn: async () => {
      const { data } = await api.get<Category[]>("/products/categories", {
        params: nonEmpty ? { non_empty: true } : undefined,
      });
      return data;
    },
    staleTime: 5 * 60_000,
  });
}

export function useRelatedProducts(categorySlug: string | undefined, excludeId: string | undefined) {
  return useQuery({
    queryKey: ["products", "related", categorySlug],
    queryFn: async () => {
      const { data } = await api.get<ProductListResponse>("/products", {
        params: { category: categorySlug, page_size: 6 },
      });
      return filterStorefrontProductList(data);
    },
    staleTime: 60_000,
    enabled: Boolean(categorySlug),
    select: (data) => data.items.filter((item) => item.id !== excludeId).slice(0, 4),
  });
}
