import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { filterStorefrontProductList, isValidStorefrontProduct } from "@/lib/productGuards";
import type { Category, Product, ProductFilters, ProductListResponse } from "@/types/product";

export function useProducts(filters: ProductFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: async () => {
      const { data } = await api.get<ProductListResponse>("/products", { params: filters });
      return filterStorefrontProductList(data);
    },
    enabled,
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data } = await api.get<Product>(`/products/${slug}`);
      if (!isValidStorefrontProduct(data)) {
        throw new Error("Product unavailable");
      }
      return data;
    },
    enabled: Boolean(slug),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await api.get<Category[]>("/products/categories");
      return data;
    },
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
    enabled: Boolean(categorySlug),
    select: (data) => data.items.filter((item) => item.id !== excludeId).slice(0, 4),
  });
}
