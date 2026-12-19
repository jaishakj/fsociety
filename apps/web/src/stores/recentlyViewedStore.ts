import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Product } from "@/types/product";

export interface RecentProductEntry {
  id: string;
  slug: string;
  name: string;
  price: string;
  currency: string;
  image: string | null;
  categorySlug: string;
  categoryName: string;
  stock: number;
  viewedAt: number;
}

interface RecentlyViewedState {
  items: RecentProductEntry[];
  recordView: (product: Product) => void;
  clear: () => void;
}

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      items: [],
      recordView: (product) =>
        set((state) => {
          const entry: RecentProductEntry = {
            id: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            currency: product.currency,
            image: product.images[0]?.url ?? null,
            categorySlug: product.category.slug,
            categoryName: product.category.name,
            stock: product.stock,
            viewedAt: Date.now(),
          };
          return {
            items: [entry, ...state.items.filter((item) => item.id !== product.id)].slice(0, 12),
          };
        }),
      clear: () => set({ items: [] }),
    }),
    {
      name: "fsociety-recent-views",
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const valid = state.items.filter((item) => Number(item.price) >= 99);
        if (valid.length !== state.items.length) {
          state.items = valid;
        }
      },
    },
  ),
);
