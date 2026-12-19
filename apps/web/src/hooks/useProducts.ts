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
    placeholderData: (previous) => previous,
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

        // Fallback when navigating with a clean hyphenated slug against an un-migrated API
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
