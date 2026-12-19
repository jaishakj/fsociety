import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Product } from "@/types/product";

export const DEFAULT_WISHLIST_FOLDERS = ["Saved", "Evening", "Everyday", "Workwear"] as const;

export interface WishlistItem {
  id: string;
  slug: string;
  name: string;
  price: string;
  currency: string;
  image: string | null;
  categorySlug: string;
  categoryName: string;
  folder?: string;
  targetPrice?: number | null;
  notifyOnRestock?: boolean;
  savedStock?: number;
}

interface WishlistState {
  items: WishlistItem[];
  folders: string[];
  toggle: (product: Product, folder?: string) => void;
  remove: (id: string) => void;
  /** Re-inserts a previously removed item at its original position for undo. */
  restore: (item: WishlistItem, index: number) => void;
  setFolder: (id: string, folder: string) => void;
  addFolder: (name: string) => void;
  setPriceWatch: (id: string, targetPrice: number | null) => void;
  setRestockWatch: (id: string, notify: boolean) => void;
  importItems: (products: Product[], folder?: string) => number;
  clear: () => void;
  has: (id: string) => boolean;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      folders: [...DEFAULT_WISHLIST_FOLDERS],

      toggle: (product, folder = "Saved") =>
        set((state) => {
          const exists = state.items.some((item) => item.id === product.id);
          if (exists) {
            return { items: state.items.filter((item) => item.id !== product.id) };
          }
          return {
            items: [
              ...state.items,
              {
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                currency: product.currency,
                image: product.images[0]?.url ?? null,
                categorySlug: product.category.slug,
                categoryName: product.category.name,
                folder,
                targetPrice: null,
                notifyOnRestock: false,
                savedStock: product.stock,
              },
            ],
          };
        }),

      remove: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),

      restore: (item, index) =>
        set((state) => {
          if (state.items.some((current) => current.id === item.id)) return state;
          const items = [...state.items];
          items.splice(Math.max(0, Math.min(index, items.length)), 0, item);
          return { items };
        }),

      setFolder: (id, folder) =>
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, folder } : item)),
          folders: state.folders.includes(folder) ? state.folders : [...state.folders, folder],
        })),

      addFolder: (raw) => {
        const clean = raw.trim().slice(0, 24);
        if (!clean) return;
        set((state) => ({
          folders: state.folders.some((f) => f.toLowerCase() === clean.toLowerCase())
            ? state.folders
            : [...state.folders, clean],
        }));
      },

      setPriceWatch: (id, targetPrice) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, targetPrice } : item,
          ),
        })),

      setRestockWatch: (id, notifyOnRestock) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, notifyOnRestock } : item,
          ),
        })),

      importItems: (products, folder = "Saved") => {
        let addedCount = 0;
        set((state) => {
          const existingIds = new Set(state.items.map((i) => i.id));
          const additions: WishlistItem[] = [];
          for (const product of products) {
            if (!existingIds.has(product.id)) {
              addedCount += 1;
              additions.push({
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                currency: product.currency,
                image: product.images[0]?.url ?? null,
                categorySlug: product.category.slug,
                categoryName: product.category.name,
                folder,
                targetPrice: null,
                notifyOnRestock: false,
                savedStock: product.stock,
              });
            }
          }
          return additions.length > 0 ? { items: [...state.items, ...additions] } : state;
        });
        return addedCount;
      },

      clear: () => set({ items: [] }),

      has: (id) => get().items.some((item) => item.id === id),
    }),
    {
      name: "fsociety-wishlist",
      version: 2,
      migrate: (persisted) => {
        const raw = (persisted ?? {}) as Partial<WishlistState>;
        const items = Array.isArray(raw.items)
          ? raw.items.map((item) => ({ ...item, folder: item.folder ?? "Saved" }))
          : [];
        const folders = Array.isArray(raw.folders) && raw.folders.length > 0
          ? raw.folders
          : [...DEFAULT_WISHLIST_FOLDERS];
        return { ...raw, items, folders } as WishlistState;
      },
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
